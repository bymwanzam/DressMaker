// Serves the Cutline site. No dependencies.
//   npm start            -> http://localhost:4173
//   PORT=8080 npm start  -> another port
//
//   /            landing page                       site/index.html
//   /studio/     the pattern studio                 cutline/ (index.html, app.js, draft.js)
//   /sketch/     T-shirt sketch and flat pattern    site/sketch.html + tshirt-technical-sketch.svg / .png
//   /brand.css, /theme.js, /favicon.svg            the shared design system, from site/
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const SITE = path.join(ROOT, 'site');
const MOUNTS = [
  { prefix: '/studio/', dir: path.join(ROOT, 'cutline') },
  { prefix: '/sketch/', dir: ROOT, only: /^tshirt-technical-sketch\.(svg|png)$/, index: path.join(SITE, 'sketch.html') },
  { prefix: '/', dir: SITE, only: /^(index\.html|brand\.css|theme\.js|favicon\.svg)$/ },
];
const REDIRECTS = { '/studio': '/studio/', '/sketch': '/sketch/' };
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon',
};

// The file a request path maps to, or null when it is not one we serve.
function resolve(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; }
  if (p.includes('\0')) return null;
  for (const m of MOUNTS) {
    if (!p.startsWith(m.prefix)) continue;
    let rel = p.slice(m.prefix.length);
    if (rel === '' && m.index) return m.index;
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    if (m.only && !m.only.test(rel)) return null;
    const file = path.resolve(m.dir, rel);
    if (file !== m.dir && !file.startsWith(m.dir + path.sep)) return null; // no climbing out with ../
    return file;
  }
  return null;
}

function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
    return;
  }
  const bare = req.url.split('?')[0];
  if (REDIRECTS[bare]) { res.writeHead(301, { Location: REDIRECTS[bare] }).end(); return; }
  const file = resolve(req.url);
  if (!file) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found'); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found'); return; }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 4173;
  http.createServer(handler).listen(port, () => {
    console.log(`Cutline is running:`);
    console.log(`  Home     http://localhost:${port}/`);
    console.log(`  Studio   http://localhost:${port}/studio/`);
    console.log(`  Sketch   http://localhost:${port}/sketch/`);
  });
}

module.exports = { handler, resolve };
