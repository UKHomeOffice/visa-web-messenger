const { buildSummary, buildPayload } = require('../../bin/summarise_playwright_report');

const report = {
  stats: {
    expected: 2,
    unexpected: 0,
    flaky: 1,
    skipped: 1
  },
  errors: [],
  suites: [{
    specs: [
      { tests: [{ status: 'expected' }] },
      { tests: [{ status: 'expected' }] },
      { tests: [{ status: 'flaky' }] },
      { tests: [{ status: 'skipped' }] }
    ],
    suites: []
  }]
};

describe('Playwright report summary', () => {
  it('summarizes consistent test outcomes', () => {
    const summary = buildSummary(report, 0, '123', null);

    expect(summary).toMatchObject({
      valid: true,
      testStatus: 'Passed',
      buildNumber: '123',
      counts: { expected: 2, unexpected: 0, flaky: 1, skipped: 1 },
      discovered: 4
    });
  });

  it('marks inconsistent test outcomes as invalid', () => {
    const summary = buildSummary({
      ...report,
      stats: { ...report.stats, expected: 1 }
    }, 1, '123', null);

    expect(summary.valid).toBe(false);
    expect(summary.testStatus).toBe('Failed');
    expect(summary.issues).toContain('Playwright stats.expected is missing, invalid, or inconsistent');
  });

  it('does not report success when unexpected outcomes exist', () => {
    const failingReport = {
      ...report,
      stats: { ...report.stats, expected: 1, unexpected: 1 },
      suites: [{
        specs: [
          { tests: [{ status: 'expected' }] },
          { tests: [{ status: 'unexpected' }] },
          { tests: [{ status: 'flaky' }] },
          { tests: [{ status: 'skipped' }] }
        ],
        suites: []
      }]
    };

    const summary = buildSummary(failingReport, 0, '123', null);

    expect(summary.valid).toBe(false);
    expect(summary.testStatus).toBe('Failed');
    expect(summary.issues).toContain('Playwright exited successfully despite unexpected test outcomes');
  });

  it.each(['', ' ', null, '00', '256'])('rejects invalid exit status %p', (exitCode) => {
    const summary = buildSummary(report, exitCode, '123');

    expect(summary.valid).toBe(false);
    expect(summary.testStatus).toBe('Failed');
  });

  it('rejects a missing or empty test report', () => {
    const summary = buildSummary({ stats: {}, errors: [], suites: [] }, 0, '123');

    expect(summary.valid).toBe(false);
    expect(summary.testStatus).toBe('Failed');
    expect(summary.issues).toContain('No Playwright test outcomes were reported');
  });
});

describe('nightly Slack payload', () => {
  const env = {
    DRONE_BUILD_NUMBER: '123',
    DRONE_BUILD_STATUS: 'failure',
    DRONE_BRANCH: 'main',
    DRONE_BUILD_LINK: 'https://drone.example.test/build/123',
    NIGHTLY_E2E_BASE_URL: 'visa.example.test'
  };
  const summary = buildSummary(report, 0, '123');
  const input = {
    summary,
    status: '123:0',
    reportUrl: 'https://reports.example.test/report.html',
    reportBuild: '123',
    env
  };

  it('renders the requested passing preview, counts, build status and report link', () => {
    const payload = buildPayload(input);
    const attachment = payload.attachments[0];

    expect(payload.text).toBe([
      '****************** Start of visa-web-messenger Test Report ******************',
      'Nightly Playwright Tests',
      'Status: Passed'
    ].join('\n'));
    expect(attachment.color).toBe('good');
    expect(attachment.image_url).toBe('https://slack-imgs.com/?c=1&o1=ro&url=https%3A%2F%2Fmedia.giphy.com%2Fmedia%2FxT5LMMETA7GN69gE7u%2Fgiphy.gif');
    expect(attachment.text).toContain('Status: failure');
    expect(attachment.text).toContain('Test Status: Passed');
    expect(attachment.text).toContain('Environment: https://visa.example.test');
    expect(attachment.text).toContain('Passed: 50.0% No Of Tests: 2');
    expect(attachment.text).toContain('Flaky: 25.0% No Of Tests: 1');
    expect(attachment.text).toContain('Total Results Reported: 4 of 4');
    expect(attachment.text).toContain('<https://reports.example.test/report.html|View Test Report> (downloads the single-file Allure HTML report');
    expect(attachment.text).not.toContain('Results: VALID');
    expect(attachment.text).not.toContain('Show more');
  });

  it('reports a failing Playwright run even when Drone reports success', () => {
    const payload = buildPayload({
      ...input,
      summary: buildSummary(report, 1, '123'),
      status: '123:1',
      env: { ...env, DRONE_BUILD_STATUS: 'success' }
    });

    expect(payload.text).toContain('Status: Failed');
    expect(payload.attachments[0].color).toBe('danger');
    expect(payload.attachments[0].image_url).toBe('https://slack-imgs.com/?c=1&o1=ro&url=https%3A%2F%2Fmedia.giphy.com%2Fmedia%2FgXF3P4m5CMPTy%2Fgiphy.gif');
    expect(payload.attachments[0].text).toContain('Status: success');
    expect(payload.attachments[0].text).toContain('Test Status: Failed');
  });

  it.each(['', '122:0', '123:', '123:00', '123:1'])(
    'reports invalid or stale saved status %p as failed', (status) => {
      const payload = buildPayload({ ...input, status });

      expect(payload.attachments[0].color).toBe('danger');
      expect(payload.attachments[0].text).toContain('Results: INVALID');
      expect(payload.attachments[0].text).toContain('Passed: N/A No Of Tests: N/A');
    }
  );

  it('rejects stale summary or report files independently', () => {
    const payload = buildPayload({
      ...input,
      summary: { ...summary, buildNumber: '122' },
      reportBuild: '122'
    });

    expect(payload.attachments[0].color).toBe('danger');
    expect(payload.attachments[0].text).toContain('Results: INVALID');
    expect(payload.attachments[0].text).toContain('Allure report unavailable');
    expect(payload.attachments[0].text).not.toContain(input.reportUrl);
  });
});
