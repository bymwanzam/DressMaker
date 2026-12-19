// server.js: serves the landing page, the studio and the sketch, and nothing outside them.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { handler, resolve } = require('../server.js');

const ROOT = path.resolve(__dirname, '..');

test('request paths map to the site, the studio and the sketch files only', () => {
  assert.equal(resolve('/'), path.join(ROOT, 'site', 'index.html'));
  assert.equal(resolve('/brand.css'), path.join(ROOT, 'site', 'brand.css'));
  assert.equal(resolve('/studio/'), path.join(ROOT, 'cutline', 'index.html'));
  assert.equal(resolve('/studio/draft.js?v=2'), path.join(ROOT, 'cutline', 'draft.js'));
  assert.equal(resolve('/sketch/'), path.join(ROOT, 'site', 'sketch.html'));
  assert.equal(resolve('/sketch/tshirt-technical-sketch.svg'), path.join(ROOT, 'tshirt-technical-sketch.svg'));
  for (const bad of ['/sketch/server.js', '/sketch/package.json', '/server.js', '/package.json', '/sketch.html',
    '/../server.js', '/%2e%2e/server.js', '/studio/..%5c..%5cserver.js', '/studio/%2e%2e/server.js', '/%E0%A4%A', '/studio/%00']) {
    assert.equal(resolve(bad), null, `${bad} must not be served`);
  }
});

test('the server answers each page with the right status and content type', async (t) => {
  const srv = http.createServer(handler);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  t.after(() => srv.close());
  const base = `http://127.0.0.1:${srv.address().port}`;
  const get = (p, init) => fetch(base + p, { redirect: 'manual', ...init });

  let r = await get('/');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.match(await r.text(), /Patterns drafted to the/);

  r = await get('/studio/');
  assert.equal(r.status, 200);
  const studio = await r.text();
  assert.match(studio, /<script src="draft\.js"><\/script>/);
  assert.match(studio, /id="garments"/);

  r = await get('/studio/draft.js');
  assert.match(r.headers.get('content-type'), /javascript/);
  r = await get('/brand.css');
  assert.match(r.headers.get('content-type'), /text\/css/);

  r = await get('/sketch/');
  assert.match(await r.text(), /<script src="\/tee\.js">/);
  r = await get("/tee.js"); assert.equal(r.status, 200); assert.match(r.headers.get("content-type"), /javascript/);
  r = await get('/sketch/tshirt-technical-sketch.svg');
  assert.equal(r.headers.get('content-type'), 'image/svg+xml');

  r = await get('/studio');
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), '/studio/');

  assert.equal((await get('/nope.js')).status, 404);
  assert.equal((await get('/server.js')).status, 404);
  assert.equal((await get('/', { method: 'POST' })).status, 405);
});

test('the studio page keeps every element the app script looks up', async () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(path.join(ROOT, 'cutline', 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'cutline', 'app.js'), 'utf8');
  const ids = new Set([...js.matchAll(/\$\('([A-Za-z][\w]*)'\)/g)].map((m) => m[1]));
  const dynamic = /^(w_|m_|s_)/; // created by the script itself
  for (const id of ids) {
    if (dynamic.test(id)) continue;
    assert.match(html, new RegExp(`id="${id}"`), `index.html is missing #${id}, which app.js uses`);
  }
});
