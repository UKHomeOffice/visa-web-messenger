'use strict';

const fs = require('node:fs');

const CATEGORIES = [
  { key: 'expected', label: 'Passed' },
  { key: 'unexpected', label: 'Failed' },
  { key: 'flaky', label: 'Flaky' },
  { key: 'skipped', label: 'Skipped' }
];

function collectOutcomes(suites, outcomes = []) {
  if (!Array.isArray(suites)) {
    throw new Error('Playwright suites are missing or invalid');
  }
  for (const suite of suites) {
    if (!suite || typeof suite !== 'object' || !Array.isArray(suite.specs)) {
      throw new Error('Playwright suite data is invalid');
    }
    for (const spec of suite.specs) {
      if (!spec || !Array.isArray(spec.tests)) {
        throw new Error('Playwright test data is invalid');
      }
      for (const test of spec.tests) {
        if (!test || !CATEGORIES.some(({ key }) => key === test.status)) {
          throw new Error('Playwright test outcome is missing or invalid');
        }
        outcomes.push(test.status);
      }
    }
    collectOutcomes(suite.suites === undefined ? [] : suite.suites, outcomes);
  }
  return outcomes;
}

function buildSummary(report, rawExitCode, buildNumber, readError) {
  const exitCode = Number.isInteger(Number(rawExitCode)) ? Number(rawExitCode) : null;
  const issues = [];
  if (exitCode === null || exitCode < 0 || exitCode > 255) {
    issues.push('Playwright exit status is missing or invalid');
  }
  if (!buildNumber) {
    issues.push('Drone build number is missing');
  }
  if (readError) {
    issues.push(readError);
  }

  let counts = null;
  let discovered = null;
  try {
    if (!report || typeof report !== 'object' || !report.stats ||
        !Array.isArray(report.errors)) {
      throw new Error('Playwright statistics or run errors are missing or invalid');
    }
    const outcomes = collectOutcomes(report.suites);
    discovered = outcomes.length;
    if (!discovered) {
      throw new Error('No Playwright test outcomes were reported');
    }
    counts = {};
    for (const { key } of CATEGORIES) {
      const count = report.stats[key];
      if (!Number.isSafeInteger(count) || count < 0 ||
          count !== outcomes.filter((status) => status === key).length) {
        throw new Error(`Playwright stats.${key} is missing, invalid, or inconsistent`);
      }
      counts[key] = count;
    }
    if (exitCode === 0 && counts.unexpected > 0) {
      throw new Error('Playwright exited successfully despite unexpected test outcomes');
    }
    if (report.errors.length) {
      throw new Error(`${report.errors.length} Playwright run error(s); see build logs`);
    }
  } catch (error) {
    issues.push(error.message);
    counts = null;
    discovered = null;
  }

  return {
    valid: issues.length === 0,
    testStatus: issues.length === 0 && exitCode === 0 ? 'Passed' : 'Failed',
    buildNumber: buildNumber || null,
    playwrightExitCode: exitCode,
    counts,
    discovered,
    issues
  };
}

function summaryText(summary) {
  if (!summary.counts) {
    return [
      'Passed: N/A',
      'Failed: N/A',
      'Flaky: N/A',
      'Skipped: N/A',
      `Results: INVALID (${summary.issues.join('; ')})`
    ].join('\n');
  }
  const lines = CATEGORIES.map(({ key, label }) => `${label}: ${summary.counts[key]}`);
  lines.push(`Total tests: ${summary.discovered}`);
  if (!summary.valid) {
    lines.push(`Results: INVALID (${summary.issues.join('; ')})`);
  }
  return lines.join('\n');
}

function readOptional(path) {
  try {
    return fs.readFileSync(path, 'utf8').trim();
  } catch (error) {
    if (error.code !== 'ENOENT') {
      process.stderr.write(`Unable to read ${path}: ${error.message}\n`);
    }
    return '';
  }
}

function slackPayload(dir) {
  let summary;
  try {
    summary = JSON.parse(readOptional(`${dir}/nightly-playwright-summary.json`));
  } catch (error) {
    summary = {
      testStatus: 'Failed',
      issues: [`Playwright summary is missing or invalid: ${error.message}`],
      counts: null
    };
  }

  const buildNumber = process.env.DRONE_BUILD_NUMBER || 'unknown';
  const reportUrl = readOptional(`${dir}/nightly-playwright-report-url.txt`);
  const reportBuild = readOptional(`${dir}/nightly-playwright-report-build.txt`);
  const buildLink = process.env.DRONE_BUILD_LINK || '';
  const reportLink = reportBuild === buildNumber && /^https:\/\/\S+$/.test(reportUrl)
    ? `<${reportUrl}|Download Playwright report>`
    : `<${buildLink}|View Drone build>`;
  const serviceUrl = process.env.NIGHTLY_E2E_BASE_URL || 'unavailable';
  const attachmentText = [
    `Service: Visa Web Messenger`,
    `Branch: ${process.env.DRONE_BRANCH || 'unknown'}`,
    `Environment: ${serviceUrl}`,
    `Build: <${buildLink}|#${buildNumber}>`,
    '',
    summaryText(summary),
    '',
    reportLink
  ].join('\n');

  return {
    text: `Nightly Visa Web Messenger E2E: ${summary.testStatus || 'Failed'}`,
    attachments: [{
      color: summary.testStatus === 'Passed' ? 'good' : 'danger',
      fallback: `Nightly Visa Web Messenger E2E: ${summary.testStatus || 'Failed'}`,
      text: attachmentText,
      mrkdwn_in: ['text']
    }]
  };
}

function main() {
  if (process.argv[2] === '--slack-payload') {
    if (!process.argv[3]) {
      throw new Error('Usage: node bin/summarise_playwright_report.js --slack-payload <artifact-directory>');
    }
    process.stdout.write(`${JSON.stringify(slackPayload(process.argv[3]))}\n`);
    return;
  }

  const [inputPath, textOutputPath, rawExitCode, jsonOutputPath, buildNumber] =
    process.argv.slice(2);
  if (!inputPath || !textOutputPath || rawExitCode === undefined || !jsonOutputPath || !buildNumber) {
    throw new Error(
      'Usage: node bin/summarise_playwright_report.js <playwright-json> <summary-txt> ' +
      '<playwright-exit-code> <summary-json> <build-number>'
    );
  }

  let report;
  let readError;
  try {
    report = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  } catch (error) {
    readError = `Unable to read Playwright results: ${error.message}`;
  }

  const summary = buildSummary(report, rawExitCode, buildNumber, readError);
  const text = summaryText(summary);
  fs.writeFileSync(textOutputPath, `${text}\n`, 'utf8');
  fs.writeFileSync(jsonOutputPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
  process.stdout.write(`${text}\n`);
  if (!summary.valid) {
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = { buildSummary, summaryText, slackPayload };
