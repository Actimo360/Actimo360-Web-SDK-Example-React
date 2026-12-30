// A stand-in for the Actimo360 server, so the demo can be shown without a real one.
//
//   npm run mock          # http://localhost:4190
//
// Then put http://localhost:4190 in the "Base URL" field. Any tenant, portal and tree work;
// the tree id "silent" never reports itself ready, which is how you show "Still not open".
//
// It answers /embed/{tenantSlug}/{portalId}/{treeId} with a page that speaks the same four
// messages the real Help Center does, and shows what the SDK sent it.
import { createServer } from 'node:http';

// 4190, not 4173/4174: those are the SDK repository's own end-to-end servers.
const PORT = Number(process.env.PORT ?? 4190);

const page = (tenantSlug, portalId, treeId) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Mock Help Center</title>
<style>
  :root { color-scheme: light dark; }
  body { margin:0; font:14px/1.6 system-ui,sans-serif; background:#fff; color:#141a21;
         display:grid; grid-template-rows:auto 1fr; height:100vh; }
  @media (prefers-color-scheme: dark) { body { background:#10151c; color:#e7edf4 } }
  header { padding:14px 18px; border-bottom:1px solid #8883; display:flex; gap:10px; align-items:center }
  h1 { font-size:14px; margin:0; font-weight:650 }
  .tag { font:11px ui-monospace,monospace; border:1px solid #8885; border-radius:999px; padding:1px 8px; opacity:.8 }
  main { padding:18px; overflow:auto }
  h2 { font-size:12px; text-transform:uppercase; letter-spacing:.05em; opacity:.6; margin:0 0 6px }
  dl { display:grid; grid-template-columns:auto 1fr; gap:4px 14px; margin:0 0 18px;
       font:12.5px ui-monospace,monospace }
  dt { opacity:.6 }
  dd { margin:0; word-break:break-all }
  .waiting { opacity:.6 }
</style>
</head>
<body>
<header>
  <h1>Help Center (mock)</h1>
  <span class="tag">${tenantSlug} / ${portalId} / ${treeId}</span>
</header>
<main>
  <h2>Address</h2>
  <dl id="address"></dl>
  <h2>Context the SDK sent</h2>
  <div id="context" class="waiting">Waiting for HC_SET_CONTEXT…</div>
</main>
<script>
  const url = new URL(location.href);
  const instanceId = url.searchParams.get('instanceId');
  const tree = ${JSON.stringify(treeId)};

  const rows = (pairs) => pairs
    .map(([key, value]) => '<dt>' + key + '</dt><dd>' + value + '</dd>')
    .join('');

  document.getElementById('address').innerHTML = rows([
    ['visibility', url.searchParams.get('visibility') ?? '—'],
    ['tags[]', url.searchParams.getAll('tags[]').join(', ') || '—'],
    ['instanceId', instanceId ?? '—']
  ]);

  let hostOrigin = null;
  addEventListener('message', (event) => {
    if (event.source !== parent) return;
    if (hostOrigin !== null && event.origin !== hostOrigin) return;
    const data = event.data || {};
    if (data.instanceId !== instanceId) return;

    if (data.type === 'HC_SET_CONTEXT') {
      const first = hostOrigin === null;
      hostOrigin = event.origin;
      const payload = data.payload || {};
      const user = payload.user;
      const box = document.getElementById('context');
      box.className = '';
      box.innerHTML = '<dl>' + rows([
        ['user', user ? JSON.stringify(user) : 'null (logged out)'],
        ['token', payload.token ? 'present (' + String(payload.token).length + ' chars)' : 'none'],
        ['refreshToken', payload.refreshToken ? 'present' : 'none'],
        ['categoryTags', (payload.categoryTags || []).join(', ') || '—'],
        ['formInitializers', JSON.stringify(payload.formInitializers || {})]
      ]) + '</dl>';

      // The tree id "refresh" asks for a new token once, to exercise onRefreshToken().
      if (first && tree === 'refresh') {
        parent.postMessage({ type: 'HC_TOKEN_REFRESH_REQUEST', instanceId }, hostOrigin);
      }
    }

    if (data.type === 'HC_TOKEN_REFRESH_RESPONSE' || data.type === 'HC_TOKEN_REFRESH_FAILED') {
      const line = document.createElement('p');
      line.textContent = data.type + ' ' + (data.error ?? 'ok');
      document.querySelector('main').append(line);
    }
  });

  // The tree id "silent" never says it is ready, so the demo shows "Still not open".
  if (tree !== 'silent') parent.postMessage({ type: 'HC_EMBED_READY', instanceId }, '*');
</script>
</body>
</html>`;

createServer((request, response) => {
	const url = new URL(request.url ?? '/', `http://localhost:${PORT}`);
	const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
	if (parts[0] === 'embed' && parts.length >= 4) {
		response.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' });
		response.end(page(parts[1], parts[2], parts[3]));
		return;
	}
	response.writeHead(404, { 'content-type': 'text/plain' });
	response.end('Only /embed/{tenantSlug}/{portalId}/{treeId} is served here.');
}).listen(PORT, () => {
	console.log(`Mock Help Center server on http://localhost:${PORT}`);
	console.log('Put that address in the demo’s "Base URL" field.');
});
