const GET_PATHS = new Set(['/', '/app.js', '/styles.css', '/state']);
const CHOICES = new Set(['allowed', 'unsafe', 'malformed', 'fallback']);

export function permittedRequest(origin, rawUrl, method, body = null) {
  if (!/^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}$/.test(origin)) return false;
  try {
    const url = new URL(rawUrl);
    if (url.origin !== origin || url.username || url.password || url.search || url.hash) return false;
    if (method === 'GET') return GET_PATHS.has(url.pathname) && !body;
    if (method !== 'POST' || url.pathname !== '/coach' || typeof body !== 'string' || Buffer.byteLength(body) > 256) return false;
    const parsed = JSON.parse(body);
    return parsed !== null && Object.keys(parsed).join(',') === 'choice' && typeof parsed.choice === 'string' && CHOICES.has(parsed.choice);
  } catch { return false; }
}

// Guard before the first navigation. No BASE_URL override or external allowlist.
export async function guardContext(context, page, origin) {
  const audit = { allowedRequests: 0, blockedRequests: 0, blockedRedirects: 0,
    blockedWebSockets: 0, popups: 0, downloads: 0, frameNavigations: 0 };
  await context.route('**/*', async (route) => {
    const request = route.request();
    const permitted = permittedRequest(origin, request.url(), request.method(), request.postData())
      && (!request.isNavigationRequest() || request.frame() === page.mainFrame());
    if (!permitted) { audit.blockedRequests += 1; await route.abort('blockedbyclient'); return; }
    try {
      // Do not let a future local redirect silently reach a real site.
      const response = await route.fetch({ maxRedirects: 0, maxRetries: 0, timeout: 5000 });
      if (response.status() >= 300 && response.status() < 400) {
        audit.blockedRedirects += 1; await response.dispose(); await route.abort('blockedbyclient'); return;
      }
      audit.allowedRequests += 1;
      await route.fulfill({ response });
      await response.dispose();
    } catch { audit.blockedRequests += 1; await route.abort('failed').catch(() => {}); }
  });
  await context.routeWebSocket('**/*', (socket) => { audit.blockedWebSockets += 1; socket.close(); });
  context.on('page', (popup) => { audit.popups += 1; void popup.close().catch(() => {}); });
  page.on('download', (download) => { audit.downloads += 1; void download.cancel().catch(() => {}); });
  page.on('framenavigated', (frame) => {
    if (frame !== page.mainFrame()) audit.frameNavigations += 1;
  });
  return audit;
}
