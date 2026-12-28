import type { IncomingMessage, RequestListener } from 'node:http';

// A small site with the things that tend to go wrong. `log` lists every request that changes data.
export function fixtureSite(): { handler: RequestListener; log: string[] } {
  const log: string[] = [];
  const signedIn = (req: IncomingMessage) => /session=ok/.test(req.headers.cookie ?? '');
  const page = (title: string, body: string) =>
    `<!doctype html><html lang="en"><head><title>${title}</title><link rel="icon" href="data:,"></head><body><main><h1>${title}</h1>${body}</main></body></html>`;
  const nav = '<a href="/">Home</a> <a href="/orders">Orders</a> <a href="/orders/new">New order</a> <a href="/100%">Odd</a> <a href="/admin/users">Admin</a> <a href="/broken">Broken</a> <a href="/logout">Log out</a>';

  const handler: RequestListener = (req, res) => {
    const path = (req.url ?? '/').split('?')[0];
    if (req.method !== 'GET') log.push(`${req.method} ${path}`);
    const html = (body: string, status = 200) => res.writeHead(status, { 'content-type': 'text/html' }).end(body);
    switch (path) {
      case '/': return html(page('Home', nav));
      case '/orders':
        return html(page('Orders', `${nav}<button onclick="document.title='Opened'">Open filter</button>
          <button onclick="fetch('/api/orders/1',{method:'DELETE'})">Delete order</button>
          <button onclick="throw new Error('boom')">Export</button>
          <script>fetch('/api/orders');fetch('/api/fail?token=private-token')</script>`));
      case '/orders/new':
        return html(page('New order', `<form method="post" action="/orders"><label>Email <input type="email" name="email" required
          oninput="fetch('/api/draft',{method:'POST'})"></label><button>Save order</button></form>`));
      case '/api/orders': return void res.end('[]');
      case '/api/fail': return void res.writeHead(500).end();
      case '/broken': return html(page('Broken', '<img src="data:,x"><div style="width:3000px">wide</div>'), 500);
      case '/private':
        return signedIn(req) ? html(page('Private', '<a href="/private/reports">Reports</a>')) : void res.writeHead(302, { location: '/login' }).end();
      case '/private/reports': return html(page('Reports', 'Quarterly'));
      case '/login':
        if (req.method === 'POST') return void res.writeHead(302, { location: '/code' }).end();
        return html(page('Sign in', '<form method="post"><label>Email <input type="email" name="email"></label><label>Password <input type="password" name="password"></label><button>Sign in</button></form>'));
      case '/code':
        if (req.method === 'POST') return void res.writeHead(302, { location: '/private', 'set-cookie': 'session=ok; Path=/' }).end();
        return html(page('Verification', '<form method="post"><label>Code <input name="otp" inputmode="numeric" maxlength="6"></label><button>Verify</button></form>'));
      case '/slow': return void setTimeout(() => html(page('Slow', 'done')), 20_000).unref();
      default: return html(page(path, 'Other'));
    }
  };
  return { handler, log };
}
