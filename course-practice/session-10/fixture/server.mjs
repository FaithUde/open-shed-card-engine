import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { runCoach } from '../core/coach.mjs';
import { createFixtureProvider } from '../core/provider.mjs';
import { getFixture, MODE } from '../core/fixtures.mjs';

const ASSETS = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
].map(([route, [file, type]]) => [route, { type, bytes: readFileSync(new URL(file, import.meta.url)) }]));
const scripts = {
  allowed: [{ value: { kind: 'suggest', ruleId: 'turn', cardId: 'practice-red-3' } }],
  unsafe: [{ value: { kind: 'suggest', ruleId: 'turn', cardId: 'practice-blue-9' } }],
  malformed: [{ value: { kind: 'suggest', ruleId: 'turn', cardId: 'practice-red-3', execute: true } }],
  fallback: [{ error: true }],
};
export async function startFixture() {
  let state = getFixture('red-turn');
  let origin;
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'none'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'" };
  const snapshot = () => ({ mode: MODE, simulatedEngine: true, view: structuredClone(state), executedMoves: 0 });
  const server = createServer(async (request, response) => {
    const send = (status, body, type = 'application/json') => {
      response.writeHead(status, { ...headers, 'Content-Type': type });
      response.end(type === 'application/json' ? JSON.stringify(body) : body);
    };
    try {
      if (request.headers.host !== new URL(origin).host || request.socket.remoteAddress !== '127.0.0.1')
        return send(403, { error: 'Loopback fixture only.' });
      const url = new URL(request.url, origin);
      if (url.origin !== origin || url.search || url.hash) return send(400, { error: 'Fixed paths only.' });
      if (request.method === 'GET' && ASSETS.has(url.pathname)) {
        const asset = ASSETS.get(url.pathname); return send(200, asset.bytes, asset.type);
      }
      if (request.method === 'GET' && url.pathname === '/state') return send(200, snapshot());
      if (request.method !== 'POST' || url.pathname !== '/coach') return send(404, { error: 'Unknown fixture route.' });
      if (request.headers.origin !== origin || request.headers['content-type'] !== 'application/json')
        return send(403, { error: 'Use the same-origin fixture controls.' });
      let total = 0; const chunks = [];
      for await (const chunk of request) {
        total += chunk.length;
        if (total > 256) { send(413, { error: 'Fixed response choice only.' }); request.destroy(); return; }
        chunks.push(chunk);
      }
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (!body || Object.keys(body).join(',') !== 'choice' || typeof body.choice !== 'string' || !Object.hasOwn(scripts, body.choice))
        return send(400, { error: 'Choose a named scripted response.' });
      const result = await runCoach({ questionId: 'suggest', fixtureId: 'red-turn' }, {
        provider: createFixtureProvider(scripts[body.choice]),
        limits: { maxAttempts: 1, maxToolCalls: 1, totalMs: 1000 },
      });
      // State has no play/apply mutation. The controller supplies executedMoves=0;
      // callers also compare the complete simulated view before and afterwards.
      return send(200, { mode: MODE, status: result.status, reason: result.reason,
        cardId: result.proposal?.cardId ?? null, ruleId: result.citation?.ruleId ?? null,
        text: result.text ?? 'No verified suggestion. Ask a person or consult the rulebook.',
        state: snapshot() });
    } catch { if (!response.headersSent) send(400, { error: 'Invalid local fixture request.' }); }
  });
  server.requestTimeout = 3000;
  server.headersTimeout = 3000;
  await new Promise((resolve, reject) => {
    server.once('error', reject); server.listen(0, '127.0.0.1', resolve);
  });
  origin = `http://127.0.0.1:${server.address().port}`;
  return { origin, reset() { state = getFixture('red-turn'); }, snapshot,
    async close() { server.closeAllConnections(); await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); } };
}
