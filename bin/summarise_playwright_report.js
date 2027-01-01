'use strict';

const fs = require('node:fs');

const CATEGORIES = [
  { key: 'expected', label: 'Passed' },
  { key: 'unexpected', label: 'Failed' },
  { key: 'flaky', label: 'Flaky' },
  { key: 'skipped', label: 'Skipped' }
];

const GIFS = {
  Passed: 'https://slack-imgs.com/?c=1&o1=ro&url=https%3A%2F%2Fmedia.giphy.com%2Fmedia%2FxT5LMMETA7GN69gE7u%2Fgiphy.gif',
  Failed: 'https://slack-imgs.com/?c=1&o1=ro&url=https%3A%2F%2Fmedia.giphy.com%2Fmedia%2FgXF3P4m5CMPTy%2Fgiphy.gif'
};

function parseExitCode(value) {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 255) {
    return value;
  }
  if (typeof value === 'string' && /^(0|[1-9]\d{0,2})$/.test(value) && Number(value) <= 255) {
    return Number(value);
  }
  return null;
}

function collectOutcomes(suites, outcomes = []) {
  if (!Array.isArray(suites)) {
    throw new Error('Playwright suites are missing or invalid');
  }
  for (const suite of suites) {
    if (!suite || typeof suite !== 'object' ||
        (suite.specs !== undefined && !Array.isArray(suite.specs))) {
      throw new Error('Playwright suite data is invalid');
    }
    for (const spec of suite.specs || []) {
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
  const exitCode = parseExitCode(rawExitCode);
  const issues = [];
  if (exitCode === null) {
    issues.push('Playwright exit status is missing or invalid');
  }
  if (!buildNumber) {
    issues.push('Drone build number is missing');
  }
  if (readError) {
    issues.push(readError);
  }

  let counts = null;
  let percentages = null;
  let reported = null;
  let discovered = null;
  try {
    if (!report || typeof report !== 'object' || Array.isArray(report) ||
        !report.stats || typeof report.stats !== 'object' ||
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
    reported = CATEGORIES.reduce((sum, { key }) => sum + counts[key], 0);
    if (!Number.isSafeInteger(reported)) {
      throw new Error('Playwright result count exceeds the supported integer range');
    }
    if (exitCode === 0 && counts.unexpected > 0) {
      throw new Error('Playwright exited successfully despite unexpected test outcomes');
    }
    if (report.errors.length) {
      throw new Error(`${report.errors.length} Playwright run error(s); see build logs`);
    }
    percentages = Object.fromEntries(CATEGORIES.map(({ key }) =>
      [key, Number((counts[key] / discovered * 100).toFixed(1))]));
  } catch (error) {
    issues.push(error.message);
    counts = null;
    percentages = null;
    reported = null;
    discovered = null;
  }

  return {
    valid: issues.length === 0,
    testStatus: issues.length === 0 && exitCode === 0 ? 'Passed' : 'Failed',
    buildNumber: buildNumber || null,
    playwrightExitCode: exitCode,
    counts,
    percentages,
    reported,
    discovered,
    issues
  };
}

function summaryText(summary) {
  if (!summary.counts || !summary.percentages ||
      summary.reported === null || summary.discovered === null) {
    return [
      'Passed: N/A No Of Tests: N/A',
      'Failed: N/A No Of Tests: N/A',
      'Flaky: N/A No Of Tests: N/A',
      'Skipped: N/A No Of Tests: N/A',
      'Total Results Reported: unknown',
      `Results: INVALID (${(summary.issues || []).join('; ') || 'Playwright results are invalid'})`
    ].join('\n');
  }
  const lines = CATEGORIES.map(({ key, label }) =>
    `${label}: ${summary.percentages[key].toFixed(1)}% No Of Tests: ${summary.counts[key]}`);
  lines.push(`Total Results Reported: ${summary.reported} of ${summary.discovered}`);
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

function validSummary(summary, status, build) {
  const parts = status.split(':');
  if (!build || parts.length !== 2 || parts[0] !== build) {
    return false;
  }
  const exitCode = parseExitCode(parts[1]);
  if (exitCode === null || !summary || summary.valid !== true ||
      summary.buildNumber !== build || summary.playwrightExitCode !== exitCode ||
      summary.testStatus !== (exitCode === 0 ? 'Passed' : 'Failed') ||
      !Array.isArray(summary.issues) || summary.issues.length ||
      !Number.isSafeInteger(summary.discovered) || summary.discovered <= 0 ||
      !summary.counts || !summary.percentages) {
    return false;
  }
  const countsValid = CATEGORIES.every(({ key }) => {
    const count = summary.counts[key];
    return Number.isSafeInteger(count) && count >= 0 &&
      summary.percentages[key] === Number((count / summary.discovered * 100).toFixed(1));
  });
  return countsValid && summary.reported === summary.discovered &&
    CATEGORIES.reduce((total, { key }) => total + summary.counts[key], 0) === summary.reported &&
    !(exitCode === 0 && summary.counts.unexpected > 0);
}

function buildPayload({ summary, status, reportUrl, reportBuild, env }) {
  const buildNumber = env.DRONE_BUILD_NUMBER || '';
  const valid = validSummary(summary, status, buildNumber);
  const testStatus = valid && summary.playwrightExitCode === 0 ? 'Passed' : 'Failed';
  const results = valid ? summaryText(summary) : summaryText({
    counts: null,
    issues: ['Playwright status or results are missing, invalid, or belong to another build; see build logs']
  });
  const buildLink = env.DRONE_BUILD_LINK || '';
  const reportLink = reportBuild === buildNumber && buildNumber && /^https:\/\/\S+$/.test(reportUrl)
    ? `<${reportUrl}|View Test Report> (downloads the single-file Allure HTML report; open it in a browser)`
    : `<${buildLink}|View Drone Build> (Allure report unavailable; see build logs)`;
  const baseUrl = env.NIGHTLY_E2E_BASE_URL || '';
  const environment = baseUrl ? (/^https?:\/\//.test(baseUrl) ? baseUrl : `https://${baseUrl}`) : 'unavailable';
  const preview = [
    '****************** Start of visa-web-messenger Test Report ******************',
    'Nightly Playwright Tests',
    `Status: ${testStatus}`
  ].join('\n');
  const attachmentText = [
    'Service Name: visa-web-messenger',
    'Service Abbreviation: HVWM',
    `Status: ${env.DRONE_BUILD_STATUS || 'unknown'}`,
    `Branch: ${env.DRONE_BRANCH || 'unknown'}`,
    `Environment: ${environment}`,
    `Build: <${buildLink}|#${buildNumber || 'unknown'}>`,
    `Test Status: ${testStatus}`,
    '',
    'Test Results:',
    results,
    '',
    reportLink,
    '',
    '****************** End of visa-web-messenger Test Report ******************'
  ].join('\n');

  return {
    text: preview,
    mrkdwn: false,
    attachments: [{
      color: testStatus === 'Passed' ? 'good' : 'danger',
      fallback: preview,
      text: attachmentText,
      mrkdwn_in: ['text'],
      image_url: GIFS[testStatus]
    }]
  };
}

function slackPayload(dir) {
  let summary;
  try {
    summary = JSON.parse(readOptional(`${dir}/nightly-playwright-summary.json`));
  } catch (error) {
    process.stderr.write(`Playwright summary is missing or invalid: ${error.message}\n`);
  }
  return buildPayload({
    summary,
    status: readOptional(`${dir}/nightly-playwright-exit-code.txt`),
    reportUrl: readOptional(`${dir}/nightly-playwright-report-url.txt`),
    reportBuild: readOptional(`${dir}/nightly-playwright-report-build.txt`),
    env: process.env
  });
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

module.exports = { buildSummary, summaryText, buildPayload, slackPayload };
