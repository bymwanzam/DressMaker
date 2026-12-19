// The Ayinke Fashion drafting engine (cutline/draft.js): every garment drafts, the numbers add up,
// and matching seams match. Node's built-in runner: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../cutline/draft.js');

// Size UK 12 and chest 100 cm, the app's starting sizes (cutline/app.js W_TABLE / M_TABLE).
const W12 = { bust: 88, waist: 68, hip: 94, napeToWaist: 41, waistToHip: 20.6, armDepth: 21, backWidth: 34.4,
  chest: 32.4, shoulder: 12.25, neck: 37, upperArm: 28.6, wrist: 16, sleeveLength: 58.5 };
const W8 = { bust: 80, waist: 60, hip: 86, napeToWaist: 40.2, waistToHip: 20.2, armDepth: 20, backWidth: 32,
  chest: 30, shoulder: 11.75, neck: 35, upperArm: 25, wrist: 15, sleeveLength: 57.5 };
const W20 = { bust: 107, waist: 87, hip: 113, napeToWaist: 42.6, waistToHip: 21.4, armDepth: 23.6, backWidth: 39.8,
  chest: 37.8, shoulder: 13.4, neck: 41.6, upperArm: 37, wrist: 18, sleeveLength: 60.5 };
const M100 = { chest: 100, waist: 86, neck: 40, napeToWaist: 44.6, scyeDepth: 23, halfBack: 20, shirtLength: 79.5,
  sleeveLength: 64, wrist: 17.5 };

// The style options the app passes for "regular" fit (cutline/app.js options()).
const OPT = {
  dress: { bustEase: 8, waistEase: 4, hipEase: 4, neckline: 'round', sleeve: 'short', style: 'straight', length: 60 },
  skirt: { waistEase: 1, hipEase: 3, style: 'aline', length: 65 },
  top: { bustEase: 10, waistEase: 6, neckline: 'round', sleeve: 'short', peplum: true, peplumFullness: 'full', peplumDepth: 18 },
  shirt: { chestEase: 16, fit: 'regular', pleat: true, pocket: true },
};
const DRAW = { sa: true, saWidth: 1, hemWidth: 3 };
const measFor = (kind) => (kind === 'shirt' ? M100 : W12);
const finite = (p) => Number.isFinite(p.x) && Number.isFinite(p.y);

for (const kind of Object.keys(OPT)) {
  test(`${kind}: drafts named pieces with cutting instructions and finite outlines`, () => {
    const g = C.garment(kind, measFor(kind), OPT[kind]);
    assert.ok(g.pieces.length >= 3, `${kind} has only ${g.pieces.length} pieces`);
    for (const pc of g.pieces) {
      assert.ok(pc.name, 'every piece has a name');
      assert.match(pc.cut, /^Cut \d/, `${pc.name} says how many to cut`);
      const pts = C.outline(pc);
      assert.ok(pts.length >= 3, `${pc.name} has an outline`);
      assert.ok(pts.every(finite), `${pc.name} outline has no NaN or Infinity`);
    }
    assert.deepEqual(g.warnings, [], `${kind} drafts without warnings at a standard size`);
  });
}

test('women\'s garments draft at the smallest and largest table sizes', () => {
  for (const m of [W8, W20]) {
    for (const kind of ['dress', 'skirt', 'top']) {
      const g = C.garment(kind, m, OPT[kind]);
      for (const pc of g.pieces) assert.ok(C.outline(pc).every(finite), `${kind}, bust ${m.bust}: ${pc.name}`);
    }
  }
});

test('the finished garment is the body measurement plus the chosen ease', () => {
  assert.equal(C.garment('dress', W12, OPT.dress).finished.Bust, W12.bust + OPT.dress.bustEase);
  assert.equal(C.garment('top', W12, OPT.top).finished.Bust, W12.bust + OPT.top.bustEase);
  assert.equal(C.garment('skirt', W12, OPT.skirt).finished.Hip, W12.hip + OPT.skirt.hipEase);
  assert.equal(C.garment('shirt', M100, OPT.shirt).finished.Chest, M100.chest + OPT.shirt.chestEase);
  assert.equal(C.garment('dress', W12, OPT.dress).finished['Skirt length'], OPT.dress.length);
});

test('seams that are sewn together are the same length', () => {
  const near = (pair, tol, what) => assert.ok(Math.abs(pair[0] - pair[1]) <= tol,
    `${what}: ${pair[0].toFixed(2)} vs ${pair[1].toFixed(2)} cm`);
  for (const kind of ['dress', 'top']) {
    const ch = C.garment(kind, W12, OPT[kind]).checks;
    near(ch['Shoulder back / front'], 0.05, `${kind} shoulder`);
    near(ch['Side seam back / front'], 0.05, `${kind} bodice side seam`);
  }
  near(C.garment('skirt', W12, OPT.skirt).checks['Side seam back / front'], 0.1, 'skirt side seam');
  near(C.garment('dress', W12, OPT.dress).checks['Waist seam bodice / skirt'], 0.5, 'dress waist seam');
  near(C.garment('shirt', M100, OPT.shirt).checks['Side seam back / front'], 0.05, 'shirt side seam');
});

test('each sleeve crown is a little longer than its armhole, for easing in', () => {
  const checks = [['dress', W12], ['top', W12], ['shirt', M100]].map(([k, m]) => [k, C.garment(k, m, OPT[k]).checks['Sleeve crown / armhole']]);
  for (const [kind, [crown, armhole]] of checks) {
    const ease = crown - armhole;
    assert.ok(ease > 0.5 && ease < 5, `${kind}: crown ${crown.toFixed(1)} vs armhole ${armhole.toFixed(1)} cm`);
  }
});

test('seam allowance puts the cutting line outside the sewing line', () => {
  for (const pc of C.garment('dress', W12, OPT.dress).pieces) {
    const net = C.bbox(C.outline(pc)), cut = C.primitives(pc, DRAW).prims.find((p) => p.role === 'cut');
    const box = C.bbox(cut.pts);
    assert.ok(box.w >= net.w - 1e-6 && box.h >= net.h - 1e-6, `${pc.name}: cutting line is not inside the sewing line`);
    assert.ok(box.w > net.w || box.h > net.h, `${pc.name}: the allowance added nothing`);
  }
  // with the allowance switched off, the cutting line is the sewing line
  const pc = C.garment('skirt', W12, OPT.skirt).pieces[0];
  const cut = C.primitives(pc, { sa: false }).prims.find((p) => p.role === 'cut');
  assert.deepEqual(C.bbox(cut.pts), C.bbox(C.outline(pc)));
});

test('the pattern lays out within the sheet and exports as SVG with a 5 cm test square', () => {
  const g = C.garment('dress', W12, OPT.dress), lay = C.layout(g.pieces, DRAW, 110);
  assert.equal(lay.items.length, g.pieces.length);
  for (const it of lay.items) {
    assert.ok(it.box.x0 + it.dx >= 0 && it.box.y0 + it.dy >= 0, `${it.pc.name} is placed on the sheet`);
  }
  const svg = C.svgString(lay, {});
  assert.ok(svg.w > 0 && svg.h > 0);
  assert.match(svg.body, /5 cm<\/text>/);
  assert.doesNotMatch(svg.body, /NaN|undefined/);
});

test('fabric estimate is a sensible length and names pieces too wide for the fabric', () => {
  const g = C.garment('dress', W12, OPT.dress), est = C.fabricEstimate(g.pieces, DRAW, 150);
  assert.ok(est.length > 50 && est.length < 400, `dress needs ${est.length.toFixed(0)} cm`);
  assert.deepEqual(est.tooWide, []);
  const narrow = C.fabricEstimate(g.pieces, DRAW, 40);
  assert.ok(narrow.tooWide.length > 0, 'on 40 cm fabric some pieces do not fit across the fold');
});
