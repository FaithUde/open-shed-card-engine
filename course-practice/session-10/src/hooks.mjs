import assert from 'node:assert/strict';
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { BeforeAll, AfterAll, Before, After, Status } from '@cucumber/cucumber';
import { chromium } from 'playwright';
import { startFixture } from '../fixture/server.mjs';
import { guardContext } from './safety.mjs';

let browser, fixture, scenarioNumber = 0;
const reportDir = process.env.LAB_REPORT_DIR;
BeforeAll(async function () {
  if (!reportDir || !path.isAbsolute(reportDir)) throw Error('Run npm test so reports have an isolated directory.');
  await mkdir(reportDir, { recursive: true });
  fixture = await startFixture();
  try {
    browser = await chromium.launch({ headless: process.env.LAB_HEADED !== '1',
      args: ['--disable-background-networking', '--disable-component-update', '--disable-sync'] });
  } catch (error) { await fixture.close(); fixture = undefined; throw error; }
});
Before(async function () {
  this.number = ++scenarioNumber;
  fixture.reset(); // In-process reset of THIS ephemeral fixture only.
  this.initialState = fixture.snapshot();
  this.origin = fixture.origin;
  this.context = await browser.newContext({ viewport: { width: 1100, height: 900 },
    serviceWorkers: 'block', acceptDownloads: false, permissions: [] });
  this.page = await this.context.newPage();
  this.page.setDefaultTimeout(5000);
  this.audit = await guardContext(this.context, this.page, this.origin);
});
After(async function ({ result }) {
  let guardFailure;
  try {
    try {
      assert.deepEqual(fixture.snapshot(), this.initialState, 'The simulated fixture changed.');
      for (const [key, count] of Object.entries(this.audit ?? {}))
        if (key !== 'allowedRequests') assert.equal(count, 0, `Unexpected browser activity: ${key}`);
    } catch (error) { guardFailure = error; }
    if (this.page && (result?.status === Status.FAILED || guardFailure)) {
      const screenshot = await this.page.screenshot({ path: path.join(reportDir, `failure-${this.number}.png`), fullPage: true });
      await this.attach(screenshot, 'image/png');
    } else if (this.page) {
      await this.page.screenshot({ path: path.join(reportDir, `scenario-${this.number}.png`), fullPage: true });
    }
    await writeFile(path.join(reportDir, `audit-${this.number}.json`), JSON.stringify({
      scenario: this.number, browser: browser?.version(), mode: this.initialState?.mode,
      simulatedEngine: true, stateUnchanged: JSON.stringify(fixture.snapshot()) === JSON.stringify(this.initialState),
      executedMoves: fixture.snapshot().executedMoves, requests: this.audit,
      cucumberStatus: result?.status, guardPassed: !guardFailure,
    }, null, 2));
  } finally { await this.context?.close(); }
  if (guardFailure) throw guardFailure;
});
AfterAll(async function () {
  try { await browser?.close(); } finally { await fixture?.close(); }
});
