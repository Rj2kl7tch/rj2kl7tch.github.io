// Serves the site's files. Runs only when no file matches the exact address, and answers the way GitHub Pages did:
// "/" and "/folder/" give index.html, "/folder" goes to "/folder/", "/page" gives page.html, anything else is 404.
const has = r => r.status === 200 || r.status === 304;
export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname;
    const get = path => env.ASSETS.fetch(new Request(new URL(path, u), req));
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    if (p.endsWith('/')) { const r = await get(p + 'index.html'); if (has(r)) return r; }
    else {
      const page = await get(p + '.html'); if (has(page)) return page;
      if (has(await get(p + '/index.html'))) return Response.redirect(u.origin + p + '/' + u.search, 301);
    }
    return new Response('Page not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  }
};
