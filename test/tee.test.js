// The T-shirt designer (site/tee.js): every combination of options draws, and the pattern pieces
// follow the choices made on the sketch page.
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../site/tee.js');

const ids = (k) => T.OPTIONS[k].map((o) => o.id);
function* every() {
  for (const silhouette of ids('silhouette')) for (const neckline of ids('neckline')) for (const sleeve of ids('sleeve'))
    for (const pocket of ids('pocket')) for (const fabric of ids('fabric')) yield { silhouette, neckline, sleeve, pocket, fabric };
}
const names = (o) => T.pieces(o).map((p) => p.id);

test('every combination draws a sketch, a pattern and a document with finite numbers', () => {
  let n = 0;
  for (const o of every()) {
    for (const view of ['both', 'front', 'back']) {
      const s = T.sketchSVG(Object.assign({ view, color: '#22324f' }, o));
      assert.doesNotMatch(s, /NaN|undefined|Infinity/, JSON.stringify(o) + ' ' + view);
    }
    const doc = T.documentSVG(o);
    assert.doesNotMatch(doc, /NaN|undefined|Infinity/, JSON.stringify(o));
    assert.equal((doc.match(/<svg\b/g) || []).length, (doc.match(/<\/svg>/g) || []).length);
    n++;
  }
  assert.equal(n, 4 * 4 * 5 * 3 * 4);
});

test('the pieces follow the options', () => {
  assert.deepEqual(names({}), ['back', 'front', 'sleeve', 'cuff', 'neckband']);          // the default: ribana, short sleeve
  assert.deepEqual(names({ fabric: 'jersey' }), ['back', 'front', 'sleeve', 'neckband']); // hemmed sleeve, no rib cuff
  assert.deepEqual(names({ sleeve: 'cap' }), ['back', 'front', 'sleeve', 'neckband']);
  assert.deepEqual(names({ sleeve: 'none' }), ['back', 'front', 'binding', 'neckband']);
  assert.deepEqual(names({ pocket: 'patch' }).slice(-1), ['pocket']);
  assert.deepEqual(names({ pocket: 'flap' }).slice(-2), ['pocket', 'flap']);
  for (const o of every()) {
    const list = T.pieces(o);
    assert.equal(new Set(list.map((p) => p.id)).size, list.length, 'piece ids are unique');
    list.forEach((p) => assert.match(p.cut, /^Cut \d/));
  }
});

test('longer sleeves are longer, and the oversized body is wider', () => {
  const sleeveH = (sleeve) => T.pieces({ sleeve }).find((p) => p.id === 'sleeve').box.h;
  assert.ok(sleeveH('cap') < sleeveH('short') && sleeveH('short') < sleeveH('elbow') && sleeveH('elbow') < sleeveH('long'));
  const bodyW = (silhouette) => T.pieces({ silhouette })[0].box.w;
  assert.ok(bodyW('slim') < bodyW('regular') && bodyW('regular') < bodyW('oversized'));
  const bodyH = (silhouette) => T.pieces({ silhouette })[0].box.h;
  assert.ok(bodyH('cropped') < bodyH('regular'));
});

test('one view or both', () => {
  const both = T.sketch({ view: 'both' }), front = T.sketch({ view: 'front' });
  assert.match(both.body, /scale\(0\.7\)/);
  assert.doesNotMatch(front.body, /scale\(0\.7\)/);
  assert.ok(both.w > front.w);
});

test('unknown options fall back to the defaults, and nothing reaches the SVG unescaped', () => {
  const o = T.normalise({ silhouette: 'x', neckline: '<script>', color: 'red"/><script>', view: 'side' });
  assert.deepEqual(o, Object.assign({}, T.DEFAULTS));
  assert.doesNotMatch(T.sketchSVG({ color: '"><x' }), /"><x/);
  assert.match(T.sketchSVG({ color: '#B4553A' }), /#B4553A/);
});

test('the specification names the choices', () => {
  const spec = Object.fromEntries(T.spec({ silhouette: 'oversized', neckline: 'v', sleeve: 'long', pocket: 'flap', fabric: 'pique', color: '#22324f' }));
  assert.equal(spec.Silhouette, 'Oversized');
  assert.equal(spec.Neckline, 'V-neck, rib band');
  assert.equal(spec.Sleeve, 'Long, rib cuff');
  assert.equal(spec.Pocket, 'Flap');
  assert.equal(spec.Colour, 'Navy');
  assert.equal(spec.Hem, 'Straight');
});

test('Ankara is woven: bias binding instead of rib, a keyhole where the head would not pass, and more room', () => {
  const ank = (o) => Object.assign({ fabric: 'ankara' }, o);
  assert.deepEqual(names(ank({})), ['back', 'front', 'sleeve', 'neckband', 'loop']);           // crew: needs the keyhole
  assert.deepEqual(names(ank({ neckline: 'v' })), ['back', 'front', 'sleeve', 'neckband']);    // a V opens wide enough
  assert.deepEqual(names(ank({ neckline: 'boat' })), ['back', 'front', 'sleeve', 'neckband']);
  const list = T.pieces(ank({ sleeve: 'none' }));
  assert.equal(list.find((p) => p.id === 'binding').cut, 'Cut 2 on the bias');
  assert.equal(list.find((p) => p.id === 'neckband').name, 'Neck binding');
  assert.ok(T.pieces(ank({}))[0].slit, 'the back is marked for the keyhole slit');
  assert.ok(!T.pieces(ank({}))[1].slit, 'the front is not');
  assert.ok(T.pieces(ank({}))[0].box.w > T.pieces({ fabric: 'ribana' })[0].box.w, 'woven body is wider');
  const spec = Object.fromEntries(T.spec(ank({})));
  assert.equal(spec.Fabric, 'Ankara (wax print)');
  assert.equal(spec.Neckline, 'Crew, bias-bound, back keyhole');
  assert.equal(spec.Sleeve, 'Short, hemmed');
  assert.match(T.sketchSVG(ank({ view: 'back' })), /stroke-width=".7"\/><circle cx="14"/);  // the wax-print motif
});
