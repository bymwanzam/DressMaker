// Serves the Ayinke Fashion site. No dependencies.
//   npm start            -> http://localhost:4173
//   PORT=8080 npm start  -> another port
//
//   /            landing page                       site/index.html
//   /studio/     the pattern studio                 cutline/ (index.html, app.js, draft.js)
//   /sketch/     T-shirt designer                   site/sketch.html + tee.js; + tshirt-technical-sketch.svg / .png
//   /photo/      upload a garment, drawing or fabric site/photo.html
//   POST /api/analyse                               reads a picture with Claude (lib/vision.js)
//   /brand.css, /theme.js, /favicon.svg            the shared design system, from site/
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const SITE = path.join(ROOT, 'site');
const MOUNTS = [
  { prefix: '/studio/', dir: path.join(ROOT, 'cutline') },
  { prefix: '/sketch/', dir: ROOT, only: /^tshirt-technical-sketch\.(svg|png)$/, index: path.join(SITE, 'sketch.html') },
  { prefix: '/photo/', dir: SITE, only: /^$/, index: path.join(SITE, 'photo.html') },
  { prefix: '/', dir: SITE, only: /^(index\.html|brand\.css|theme\.js|tee\.js|favicon\.svg)$/ },
];
const REDIRECTS = { '/studio': '/studio/', '/sketch': '/sketch/', '/photo': '/photo/' };
const MAX_BODY = 8 * 1024 * 1024; // a 5 MB picture as base64 JSON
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

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }).end(body);
}

// POST /api/analyse  { image: "data:image/jpeg;base64,..." }  ->  the design read from the picture
function analyseRoute(req, res, analyse) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) { sendJSON(res, 415, { error: 'Send JSON.' }); return; }
  if (+req.headers['content-length'] > MAX_BODY) { sendJSON(res, 413, { error: 'The picture is too large.' }); req.resume(); return; }
  let size = 0, chunks = [], done = false;
  req.on('data', (c) => {
    if (done) return;
    size += c.length;
    if (size > MAX_BODY) { done = true; sendJSON(res, 413, { error: 'The picture is too large.' }); req.resume(); return; }
    chunks.push(c);
  });
  req.on('end', async () => {
    if (done) return;
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { sendJSON(res, 400, { error: 'The request is not valid JSON.' }); return; }
    try { sendJSON(res, 200, await analyse(body && body.image)); }
    catch (e) { sendJSON(res, e.status || 500, { error: e.status ? e.message : 'The picture could not be read.' }); if (!e.status) console.error(e); }
  });
}

const handler = (req, res) => handle(req, res, (img) => require('./lib/vision.js').analyse(img));
function createHandler(opts) {
  const analyse = (opts && opts.analyse) || ((img) => require('./lib/vision.js').analyse(img));
  return (req, res) => handle(req, res, analyse);
}

function handle(req, res, analyse) {
  if (req.url.split('?')[0] === '/api/analyse') {
    if (req.method === 'POST') { analyseRoute(req, res, analyse); return; }
    res.writeHead(405, { Allow: 'POST' }).end('Method not allowed');
    return;
  }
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
    console.log(`Ayinke Fashion is running:`);
    console.log(`  Home     http://localhost:${port}/`);
    console.log(`  Studio   http://localhost:${port}/studio/`);
    console.log(`  T-shirt  http://localhost:${port}/sketch/`);
    console.log(`  Photo    http://localhost:${port}/photo/`);
  });
}

module.exports = { handler, createHandler, resolve };
