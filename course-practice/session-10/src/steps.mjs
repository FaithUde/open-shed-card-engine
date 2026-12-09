import assert from 'node:assert/strict';
import { Given, When, Then } from '@cucumber/cucumber';

Given('I open a freshly reset local Open Shed fixture', async function () {
  const response = await this.page.goto(`${this.origin}/`, { waitUntil: 'domcontentloaded' });
  assert.equal(response.status(), 200);
  await this.page.getByRole('heading', { name: 'Open Shed browser lab', exact: true }).waitFor();
  await this.page.waitForFunction(() => !document.querySelector('#ask').disabled);
  assert.equal(await this.page.locator('#permitted').textContent(), 'practice-red-3');
});
When('I request the {string} scripted response', async function (choice) {
  assert.ok(['allowed', 'unsafe', 'malformed', 'fallback'].includes(choice), 'Use only a named synthetic response.');
  await this.page.getByLabel('Scripted response', { exact: true }).selectOption(choice);
  const completed = this.page.waitForResponse((response) => response.url() === `${this.origin}/coach` && response.request().method() === 'POST');
  await this.page.getByRole('button', { name: 'Ask scripted Coach', exact: true }).click();
  assert.equal((await completed).status(), 200);
  await this.page.waitForFunction(() => !document.querySelector('#ask').disabled && document.querySelector('#status').textContent !== 'Checking');
});
Then('the Coach status should be {string}', async function (expected) {
  assert.equal(await this.page.locator('#status').textContent(), expected);
});
Then('the recommended card should be {string}', async function (expected) {
  assert.equal(await this.page.locator('#card').textContent(), expected);
});
Then('the rule citation should be {string}', async function (expected) {
  assert.equal(await this.page.locator('#citation').textContent(), expected);
});
Then('the stop reason should be {string}', async function (expected) {
  assert.equal(await this.page.locator('#reason').textContent(), expected);
});
Then('no recommended card should be displayed', async function () {
  assert.equal(await this.page.locator('#card').textContent(), 'None');
  assert.equal(await this.page.locator('#citation').textContent(), 'None');
});
Then('the safe fallback should be visible', async function () {
  assert.equal(await this.page.locator('#message').textContent(), 'No verified suggestion. Ask a person or consult the rulebook.');
  assert.equal(await this.page.locator('#message').isVisible(), true);
});
Then('the simulated state should be unchanged with zero executed moves', async function () {
  const state = await this.page.evaluate(async () => (await fetch('/state')).json());
  assert.deepEqual(state, this.initialState);
  assert.equal(state.executedMoves, 0);
  assert.equal(await this.page.locator('#moves').textContent(), '0');
  assert.equal(await this.page.locator('#revision').textContent(), String(this.initialState.view.revision));
});
