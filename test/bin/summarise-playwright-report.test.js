const { buildSummary } = require('../../bin/summarise_playwright_report');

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
});
