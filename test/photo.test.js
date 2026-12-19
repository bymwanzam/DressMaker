// "From a photo": what Claude reads from a picture becomes the studio's and the T-shirt designer's own
// settings, uploads are checked before anything is sent, and the route behaves without the network.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { toDesign, parseImage, SCHEMA } = require('../lib/vision.js');
const { createHandler, resolve } = require('../server.js');
const T = require('../site/tee.js');

const ROOT = path.join(__dirname, '..');
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const reading = (o) => Object.assign({
  kind: 'garment', garment: 'dress', neckline: 'v', sleeve: 'cap', skirt_shape: 'aline', skirt_length: 'midi', peplum: 'none',
  fit: 'close', tshirt_silhouette: 'none', tshirt_pocket: 'none', shirt_pocket: 'unknown', shirt_back_pleat: 'unknown',
  flare: 'none', hip_drape: 'none', headwrap: 'unknown', skirt_gathering: 'none', hem_border: 'unknown', trouser_zip: 'unknown',
  fabric: 'ankara', colours: ['#1D5FA8', 'gold', '#e3a72f'], description: 'A blue Ankara dress.', not_supported: 'puff sleeves', confidence: 'high',
}, o);

test('a dress reading becomes the studio dress, with its colour and an Ankara look', () => {
  const d = toDesign(reading());
  assert.equal(d.garment, 'dress');
  assert.deepEqual(d.studio.style, { neckline: 'v', sleeve: 'short', style: 'aline', fit: 'close', length: 75 }); // a cap sleeve drafts as short
  assert.equal(d.studio.print, 'ankara');
  assert.equal(d.studio.colour, '#1d5fa8');
  assert.deepEqual(d.colours, ['#1d5fa8', '#e3a72f']);  // "gold" is not a hex colour and is dropped
  assert.equal(d.notSupported, 'puff sleeves');
  assert.equal(d.tee, null);
});

test('each garment maps onto options its drafting code accepts', () => {
  assert.deepEqual(toDesign(reading({ garment: 'skirt', skirt_shape: 'pencil', skirt_length: 'maxi' })).studio.style, { style: 'pencil', fit: 'close', length: 95 });
  assert.deepEqual(toDesign(reading({ garment: 'top', peplum: 'half', neckline: 'none', sleeve: 'threequarter' })).studio.style,
    { neckline: 'round', sleeve: 'threequarter', peplum: 'half', fit: 'close', peplumDepth: 18 });
  assert.deepEqual(toDesign(reading({ garment: 'shirt', shirt_pocket: 'no', shirt_back_pleat: 'unknown' })).studio.style, { fit: 'slim', pleat: 'yes', pocket: 'no' });
  const tee = toDesign(reading({ garment: 'tshirt', neckline: 'round', sleeve: 'threequarter', tshirt_silhouette: 'oversized', tshirt_pocket: 'flap', fabric: 'knit' })).tee;
  assert.deepEqual(tee, { silhouette: 'oversized', neckline: 'crew', sleeve: 'elbow', pocket: 'flap', fabric: 'ribana', color: '#1d5fa8' });
  for (const k of ['silhouette', 'neckline', 'sleeve', 'pocket', 'fabric']) assert.ok(T.OPTIONS[k].some((o) => o.id === tee[k]), k);
});

test('the mermaid, off-shoulder, women\'s shirt and trousers readings use the studio\'s own options', () => {
  const style = (o) => toDesign(reading(o)).studio.style;
  assert.deepEqual(style({ garment: 'mermaid', neckline: 'scoop', sleeve: 'long', flare: 'full', hip_drape: 'right', headwrap: 'yes' }),
    { neckline: 'round', sleeve: 'long', flare: 'full', drape: 'right', headwrap: 'yes', fit: 'close' }); // the yoke is round or boat only
  assert.deepEqual(style({ garment: 'offshoulder', sleeve: 'threequarter', skirt_gathering: 'pleated', hem_border: 'yes' }),
    { skirt: 'pleated', sleeveLen: 'elbow', border: 'yes', fit: 'close' });
  assert.deepEqual(style({ garment: 'wshirt', sleeve: 'cap', shirt_pocket: 'yes', fit: 'relaxed' }), { sleeve: 'short', pockets: 'yes', fit: 'relaxed' });
  assert.deepEqual(style({ garment: 'trousers', trouser_zip: 'unknown', fit: 'regular' }), { closure: 'back', fit: 'regular' });
  assert.deepEqual(style({ garment: 'offshoulder', skirt_gathering: 'none', hem_border: 'unknown', sleeve: 'none' }),
    { skirt: 'gathered', sleeveLen: 'short', border: 'no', fit: 'close' });
});

test('a fabric photo or an unreadable answer drafts nothing and keeps to known values', () => {
  const f = toDesign(reading({ kind: 'fabric', garment: 'none' }));
  assert.equal(f.studio, null); assert.equal(f.tee, null); assert.equal(f.kind, 'fabric');
  const junk = toDesign({ kind: 'x', garment: '<b>', fit: 'tight', colours: 'red', confidence: 'very' });
  assert.equal(junk.kind, 'other'); assert.equal(junk.garment, null); assert.deepEqual(junk.colours, []); assert.equal(junk.confidence, 'low');
});

test('the schema asks for exactly the fields toDesign reads', () => {
  assert.deepEqual([...SCHEMA.required].sort(), Object.keys(SCHEMA.properties).sort());
  assert.equal(SCHEMA.additionalProperties, false);
});

test('uploads are checked before anything is sent', () => {
  assert.equal(parseImage(PNG).mediaType, 'image/png');
  assert.throws(() => parseImage(null), { status: 400 });
  assert.throws(() => parseImage('data:text/html;base64,PGI+'), { status: 400 });
  assert.throws(() => parseImage('data:image/svg+xml;base64,PHN2Zz4='), { status: 415 }); // SVG can carry script
  assert.throws(() => parseImage('data:image/tiff;base64,AAAA'), { status: 415 });
  assert.throws(() => parseImage('data:image/png;base64,' + 'A'.repeat(7 * 1024 * 1024)), { status: 413 });
});

test('the photo page offers the studio\'s own choices', () => {
  const page = fs.readFileSync(path.join(ROOT, 'site', 'photo.html'), 'utf8');
  const app = fs.readFileSync(path.join(ROOT, 'cutline', 'app.js'), 'utf8');
  const STUDIO = new Function('return ' + /var STUDIO = (\{[\s\S]*?\n {2}\});/.exec(page)[1])();
  const STYLE = new Function('return ' + /const STYLE = (\{[\s\S]*?\n {2}\});/.exec(app)[1])();
  for (const g of Object.keys(STYLE)) {
    for (const [key, , opts] of STYLE[g]) {
      if (!Array.isArray(opts)) continue; // lengths are numbers, offered on the photo page as a short list
      const mine = STUDIO[g].find((f) => f[0] === key);
      assert.ok(mine, g + '.' + key + ' is on the photo page');
      assert.deepEqual(mine[2].map((o) => o[0]), opts.map((o) => o[0]), g + '.' + key);
    }
  }
});

test('a T-shirt takes a fabric picture, and nothing else, as its swatch', () => {
  assert.match(T.sketchSVG({ swatch: PNG }), /<image href="data:image\/png;base64,/);
  assert.equal(T.normalise({ swatch: 'javascript:alert(1)' }).swatch, false);
  assert.equal(T.normalise({ swatch: 'data:image/svg+xml;base64,PHN2Zz4=' }).swatch, false);
  assert.equal(T.normalise({ swatch: true }).swatch, true);
  assert.equal(Object.fromEntries(T.spec({ swatch: PNG })).Colour, 'From your photo');
});

test('the analyse route: POST JSON only, size-limited, errors as JSON', async () => {
  assert.equal(resolve('/photo/'), path.join(ROOT, 'site', 'photo.html'));
  const seen = [];
  const server = http.createServer(createHandler({ analyse: async (img) => { seen.push(img); if (img === 'bad') throw Object.assign(new Error('nope'), { status: 415 }); return { garment: 'dress' }; } }));
  await new Promise((r) => server.listen(0, r));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/analyse';
  try {
    const post = (body, type) => fetch(url, { method: 'POST', headers: { 'Content-Type': type || 'application/json' }, body });
    let r = await post(JSON.stringify({ image: PNG }));
    assert.equal(r.status, 200); assert.deepEqual(await r.json(), { garment: 'dress' }); assert.equal(seen[0], PNG);
    r = await post(JSON.stringify({ image: 'bad' })); assert.equal(r.status, 415); assert.equal((await r.json()).error, 'nope');
    r = await post('{not json'); assert.equal(r.status, 400);
    r = await post('x=1', 'application/x-www-form-urlencoded'); assert.equal(r.status, 415);
    r = await post(JSON.stringify({ image: 'A'.repeat(9 * 1024 * 1024) })); assert.equal(r.status, 413);
    r = await fetch(url); assert.equal(r.status, 405);
    r = await fetch(url.replace('/api/analyse', '/photo/')); assert.equal(r.status, 200);
  } finally { server.close(); }
});
