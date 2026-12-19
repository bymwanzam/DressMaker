/* Ayinke Fashion T-shirt designer: draws the technical sketch (front and back flats) and the flat pattern
 * of a T-shirt from a set of options. Pure functions that return SVG strings, so the same code runs
 * in the browser (site/sketch.html) and in Node tests (test/tee.test.js).
 *
 * Units are drawing units (about 1 unit = 2 mm on the flat pattern); x grows right, y grows down.
 * The front is drawn centred on x = 0 with the neck points on y = 0.
 */
(function (root) {
  'use strict';

  /* ---------- the choices ---------- */
  const OPTIONS = {
    silhouette: [
      { id: 'regular', label: 'Regular', note: 'Straight body, set-in sleeve' },
      { id: 'slim', label: 'Slim', note: 'Close through chest and waist' },
      { id: 'oversized', label: 'Oversized', note: 'Boxy, dropped shoulder' },
      { id: 'cropped', label: 'Cropped', note: 'Ends above the hip' },
    ],
    neckline: [
      { id: 'crew', label: 'Crew', note: 'Round, close to the neck' },
      { id: 'scoop', label: 'Scoop', note: 'Lower and wider round' },
      { id: 'v', label: 'V-neck', note: 'Point at the centre front' },
      { id: 'boat', label: 'Boat', note: 'Wide and shallow' },
    ],
    sleeve: [
      { id: 'none', label: 'Sleeveless', note: 'Bound armholes' },
      { id: 'cap', label: 'Cap', note: 'Just covers the shoulder' },
      { id: 'short', label: 'Short', note: 'Classic tee sleeve' },
      { id: 'elbow', label: 'Elbow', note: 'Ends at the elbow' },
      { id: 'long', label: 'Long', note: 'To the wrist' },
    ],
    pocket: [
      { id: 'none', label: 'No pocket', note: 'Clean front' },
      { id: 'patch', label: 'Patch', note: 'Chest patch pocket' },
      { id: 'flap', label: 'Flap', note: 'Patch with buttoned flap' },
    ],
    fabric: [
      { id: 'ribana', label: 'Ribana', note: 'Rib knit: ribbed neckband and cuffs' },
      { id: 'jersey', label: 'Jersey', note: 'Single knit: twin-needle hems' },
      { id: 'pique', label: 'Piqué', note: 'Textured knit: ribbed trims' },
      { id: 'ankara', label: 'Ankara', note: 'Wax-print cotton: woven, no stretch, bias-bound' },
    ],
    color: [
      { id: '#f7f6f2', label: 'White' },
      { id: '#c3c6c8', label: 'Heather grey' },
      { id: '#232527', label: 'Black' },
      { id: '#22324f', label: 'Navy' },
      { id: '#b4553a', label: 'Terracotta' },
      { id: '#9fb08c', label: 'Sage' },
      { id: '#dcae45', label: 'Mustard' },
      { id: '#a9cbe4', label: 'Sky' },
    ],
  };
  const DEFAULTS = { silhouette: 'regular', neckline: 'crew', sleeve: 'short', pocket: 'none', fabric: 'ribana', color: '#f7f6f2', view: 'both', swatch: false };

  const BODY = {
    regular: { S: 70, SY: 20, C: 66, AY: 92, H: 70, L: 280, hem: 'curved' },
    slim: { S: 66, SY: 20, C: 58, AY: 90, H: 59, L: 280, hem: 'curved' },
    oversized: { S: 96, SY: 32, C: 90, AY: 116, H: 90, L: 292, hem: 'straight' },
    cropped: { S: 70, SY: 20, C: 66, AY: 92, H: 68, L: 196, hem: 'straight' },
  };
  const NECK = { // opening half-width and front depth; the back always sits 7 below the neck points
    crew: { w: 30, d: 20 }, scoop: { w: 38, d: 46 }, v: { w: 30, d: 62, v: true }, boat: { w: 50, d: 9 },
  };
  const SLEEVE = { // length along the outer edge, hem width, hang direction (x, y)
    cap: { len: 36, w: 52, u: [0.62, 0.78] },
    short: { len: 96, w: 46, u: [0.38, 0.925] },
    elbow: { len: 165, w: 40, u: [0.3, 0.954] },
    long: { len: 250, w: 32, u: [0.21, 0.978] },
  };
  const BAND = 9;   // neckband width
  const RIB = { ribana: true, pique: true };          // knits finished with rib bands and cuffs
  const WOVEN = { ankara: true };                     // no stretch: more ease, bias binding, a keyhole to get the head through
  const keyhole = (o) => !!WOVEN[o.fabric] && (o.neckline === 'crew' || o.neckline === 'scoop');
  const CUFF = 10;  // rib cuff depth

  /* ---------- small helpers ---------- */
  const f = (n) => (Math.round(n * 100) / 100).toString();
  const P = (x, y) => ({ x, y });
  const add = (a, b) => P(a.x + b.x, a.y + b.y);
  const sub = (a, b) => P(a.x - b.x, a.y - b.y);
  const mul = (a, k) => P(a.x * k, a.y * k);
  const lerp = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  const len = (a) => Math.hypot(a.x, a.y);
  const unit = (a) => { const l = len(a) || 1; return P(a.x / l, a.y / l); };
  const pt = (p) => f(p.x) + ' ' + f(p.y);
  const cubic = (p0, p1, p2, p3, t) => {
    const s = 1 - t;
    return P(s * s * s * p0.x + 3 * s * s * t * p1.x + 3 * s * t * t * p2.x + t * t * t * p3.x,
      s * s * s * p0.y + 3 * s * s * t * p1.y + 3 * s * t * t * p2.y + t * t * t * p3.y);
  };
  const curveLen = (fn, n) => { let s = 0, prev = fn(0); for (let i = 1; i <= (n || 40); i++) { const q = fn(i / (n || 40)); s += len(sub(q, prev)); prev = q; } return s; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = (list, id) => list.find((o) => o.id === id) || list[0];

  function normalise(o) {
    const out = Object.assign({}, DEFAULTS, o || {});
    for (const k of ['silhouette', 'neckline', 'sleeve', 'pocket', 'fabric']) if (!OPTIONS[k].some((x) => x.id === out[k])) out[k] = DEFAULTS[k];
    if (!/^#[0-9a-f]{6}$/i.test(out.color)) out.color = DEFAULTS.color;
    if (!['both', 'front', 'back'].includes(out.view)) out.view = DEFAULTS.view;
    // swatch: a picture of the fabric (a data URL), or true when the page keeps it elsewhere
    if (!(out.swatch === true || isSwatch(out.swatch))) out.swatch = false;
    return out;
  }
  const SWATCH = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  const isSwatch = (v) => typeof v === 'string' && v.length < 400000 && SWATCH.test(v);
  function luminance(hex) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function shade(hex, k) { // k < 0 darkens, k > 0 lightens
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return '#' + c.map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0')).join('');
  }
  function colours(o) {
    const dark = luminance(o.color) < 0.18;
    return { fill: o.color, inside: shade(o.color, dark ? 0.18 : -0.16), line: '#26292c', detail: dark ? 'rgba(255,255,255,.62)' : 'rgba(38,41,44,.72)', texture: dark ? 'rgba(255,255,255,.10)' : 'rgba(38,41,44,.07)' };
  }

  /* ---------- geometry ---------- */
  // A neckline curve from (-w, 0) to (w, 0) dipping to depth d: a point function and its path (without the M).
  function neckCurve(w, d, isV) {
    if (isV) {
      const a = P(-w, 0), m = P(0, d), b = P(w, 0);
      return { at: (t) => (t < 0.5 ? lerp(a, m, t * 2) : lerp(m, b, t * 2 - 1)), d: 'L ' + pt(m) + ' L ' + pt(b), start: a, end: b };
    }
    const k = d / 0.75, p0 = P(-w, 0), p1 = P(-w * 0.9, k), p2 = P(w * 0.9, k), p3 = P(w, 0);
    return { at: (t) => cubic(p0, p1, p2, p3, t), d: 'C ' + pt(p1) + ' ' + pt(p2) + ' ' + pt(p3), start: p0, end: p3 };
  }

  function geometry(o) {
    const b = BODY[o.silhouette], n = NECK[o.neckline];
    const g = Object.assign({}, b);
    if (WOVEN[o.fabric]) { g.C += 4; g.H += 5; }       // woven cloth needs room to move that a knit gets from stretch
    g.nw = n.w; g.ns = n.w + BAND - 1;                      // opening half-width; seam half-width (shoulder starts here)
    g.front = { open: neckCurve(n.w, n.d, n.v), seam: neckCurve(g.ns, n.d + BAND + (n.v ? 3 : 0), n.v) };
    g.back = { open: neckCurve(n.w, 7, false), seam: neckCurve(g.ns, 7 + BAND - 1, false) };
    // armhole on the body, right side: shoulder point to underarm
    g.A = P(g.S, g.SY); g.B = P(g.C, g.AY);
    g.arm = [g.A, P(g.S + 1, g.SY + 28), P(g.C + 3, g.AY - 38), g.B];
    g.armAt = (t) => cubic(g.arm[0], g.arm[1], g.arm[2], g.arm[3], t);
    if (o.sleeve !== 'none') {
      const s = SLEEVE[o.sleeve], u = unit(P(s.u[0], s.u[1]));
      const lenS = o.silhouette === 'oversized' ? s.len * 0.9 : s.len;
      const hemOut = add(g.A, mul(u, lenS)), hemIn = add(hemOut, mul(P(-u.y, u.x), s.w));
      g.sleeve = { u, len: lenS, w: s.w, hemOut, hemIn, inner: unit(sub(hemIn, g.B)) };
    }
    // the extent of the drawing (right half)
    let xmax = Math.max(g.S, g.C, g.H) + 6, ymax = g.L + 18;
    if (g.sleeve) { xmax = Math.max(xmax, g.sleeve.hemOut.x + 4, g.sleeve.hemIn.x + 4); ymax = Math.max(ymax, g.sleeve.hemOut.y + 6, g.sleeve.hemIn.y + 6); }
    g.box = { x: -xmax, y: -14, w: xmax * 2, h: ymax + 14 };
    return g;
  }

  /* ---------- the flat sketch ---------- */
  function bodyPath(g, side) {
    const neck = (side === 'front' ? g.front : g.back).seam;
    const r = (p) => pt(p), l = (p) => pt(P(-p.x, p.y));
    const a = g.arm;
    let d = 'M ' + f(g.ns) + ' 0 L ' + r(g.A) + ' C ' + r(a[1]) + ' ' + r(a[2]) + ' ' + r(g.B);
    d += ' C ' + f(g.C - 2) + ' ' + f(g.AY + 70) + ' ' + f(g.H) + ' ' + f(g.L - 90) + ' ' + f(g.H) + ' ' + f(g.L);
    d += g.hem === 'curved' ? ' Q 0 ' + f(g.L + 15) + ' ' + f(-g.H) + ' ' + f(g.L) : ' L ' + f(-g.H) + ' ' + f(g.L);
    d += ' C ' + f(-g.H) + ' ' + f(g.L - 90) + ' ' + f(-(g.C - 2)) + ' ' + f(g.AY + 70) + ' ' + l(g.B);
    d += ' C ' + l(a[2]) + ' ' + l(a[1]) + ' ' + l(g.A) + ' L ' + f(-g.ns) + ' 0 ';
    d += neck.d.replace(/^/, '') + ' Z';
    // the neck seam curve runs from (-ns, 0) to (ns, 0): exactly where the path is
    return d;
  }

  function ribs(fa, fb, n, cls) {
    let s = '';
    for (let i = 1; i < n; i++) { const t = i / n; s += 'M' + pt(fa(t)) + 'L' + pt(fb(t)); }
    return '<path class="' + cls + '" d="' + s + '"/>';
  }

  function sleeveParts(g, o, c, mirror) {
    const s = g.sleeve; if (!s) return '';
    const m = (p) => (mirror ? P(-p.x, p.y) : p);
    let out = '<path class="fab ln" d="M ' + pt(m(g.A)) + ' L ' + pt(m(s.hemOut)) + ' L ' + pt(m(s.hemIn)) + ' L ' + pt(m(g.B)) + ' Z"/>';
    const trim = RIB[o.fabric] && o.sleeve !== 'cap';
    if (trim) {
      const bo = sub(s.hemOut, mul(s.u, CUFF)), bi = sub(s.hemIn, mul(s.inner, CUFF));
      out += '<path class="fab ln" d="M ' + pt(m(bo)) + ' L ' + pt(m(s.hemOut)) + ' L ' + pt(m(s.hemIn)) + ' L ' + pt(m(bi)) + ' Z"/>';
      out += ribs((t) => m(lerp(bo, bi, t)), (t) => m(lerp(s.hemOut, s.hemIn, t)), 16, 'rib');
    } else {
      const k = o.sleeve === 'cap' ? 4 : 6;
      out += '<path class="st" d="M ' + pt(m(sub(s.hemOut, mul(s.u, k)))) + ' L ' + pt(m(sub(s.hemIn, mul(s.inner, k)))) + '"/>';
    }
    return out;
  }

  function armholeTrim(g, o, mirror) {
    if (g.sleeve) return '';
    const m = (p) => (mirror ? P(-p.x, p.y) : p);
    const inner = (t) => add(g.armAt(t), P(-7, t * 1.5));
    if (!RIB[o.fabric]) { let s = 'M' + pt(m(inner(0))); for (let i = 1; i <= 20; i++) s += 'L' + pt(m(inner(i / 20))); return '<path class="st" d="' + s + '"/>'; }
    let s = 'M' + pt(m(inner(0))); for (let i = 1; i <= 20; i++) s += 'L' + pt(m(inner(i / 20)));
    return '<path class="ln thin" d="' + s + '"/>' + ribs((t) => m(inner(t)), (t) => m(g.armAt(t)), 14, 'rib');
  }

  function neckDetail(g, o, side) {
    const nk = side === 'front' ? g.front : g.back;
    let out = '';
    if (side === 'front') { // the inside of the back, seen through the neck opening
      out += '<path d="M ' + pt(nk.open.start) + ' ' + nk.open.d + ' Q 0 -9 ' + pt(nk.open.start) + ' Z" fill="var(--inside)" class="ln"/>';
      out += '<path class="ln thin" d="M ' + f(-g.nw + 5) + ' -1.5 Q 0 -5.5 ' + f(g.nw - 5) + ' -1.5"/>';
    }
    // the band between the seam and the opening
    out += '<path class="fab ln" d="M ' + pt(nk.seam.start) + ' ' + nk.seam.d + ' L ' + pt(nk.open.end) + ' ' + reverseNeck(nk.open) + ' Z"/>';
    if (!RIB[o.fabric]) out += '<path class="st" d="M ' + pt(nk.seam.start) + ' ' + shiftNeck(nk.seam, 3.5) + '"/>';
    else {
      out += ribs(nk.open.at, nk.seam.at, side === 'front' ? 40 : 30, 'rib');
      if (side === 'front') out += '<path class="st" d="M ' + pt(P(nk.seam.start.x, nk.seam.start.y + 3)) + ' ' + shiftNeck(nk.seam, 3.5) + '"/>';
    }
    if (side === 'back' && keyhole(o)) { // a slit at the centre back, closed with a button and loop
      const y0 = 7 + BAND - 1, y1 = y0 + 30;
      out += '<path d="M -0.3 ' + f(y0) + ' Q -4.5 ' + f(y0 + 17) + ' 0 ' + f(y1) + ' Q 4.5 ' + f(y0 + 17) + ' 0.3 ' + f(y0) + ' Z" fill="var(--inside)" class="ln"/>';
      out += '<path class="st" d="M -3 ' + f(y0) + ' Q -8 ' + f(y0 + 17) + ' 0 ' + f(y1 + 4) + ' Q 8 ' + f(y0 + 17) + ' 3 ' + f(y0) + '"/>';
      out += '<circle cx="-4.2" cy="' + f(y0 - 3.5) + '" r="2.3" fill="#fbf7ee" class="ln thin"/><path class="ln thin" d="M 0.5 ' + f(y0 - 5.5) + ' q 5.5 2 0 4"/>';
    }
    if (o.neckline === 'v' && side === 'front') { const tip = nk.seam.at(0.5); out += '<path class="ln thin" d="M ' + pt(nk.open.at(0.5)) + ' L ' + pt(tip) + '"/>'; }
    return out;
  }
  function reverseNeck(c) { // path from end back to start
    let s = ''; for (let i = 19; i >= 0; i--) s += 'L ' + pt(c.at(i / 20)) + ' '; return s;
  }
  function shiftNeck(c, dy) {
    let s = ''; for (let i = 1; i <= 24; i++) { const q = c.at(i / 24); s += 'L ' + pt(P(q.x, q.y + dy)) + ' '; } return s;
  }

  function pocketParts(g, o) {
    if (o.pocket === 'none') return '';
    const x0 = Math.max(g.ns + 4, g.C * 0.28), w = 30, y0 = g.AY - 18, h = 34;
    let s = '<path class="fab ln" d="M ' + f(x0) + ' ' + f(y0) + ' h ' + w + ' v ' + h + ' l ' + f(-w / 2) + ' 5 l ' + f(-w / 2) + ' -5 Z"/>';
    s += '<path class="st" d="M ' + f(x0 + 2.5) + ' ' + f(y0 + 5) + ' v ' + f(h - 5.5) + ' l ' + f(w / 2 - 2.5) + ' 4.2 l ' + f(w / 2 - 2.5) + ' -4.2 v ' + f(-(h - 5.5)) + '"/>';
    s += '<path class="st" d="M ' + f(x0) + ' ' + f(y0 + 3) + ' h ' + w + '"/>';
    if (o.pocket === 'flap') {
      s += '<path class="fab ln" d="M ' + f(x0 - 1.5) + ' ' + f(y0 - 4) + ' h ' + f(w + 3) + ' v 9 l ' + f(-(w + 3) / 2) + ' 5 l ' + f(-(w + 3) / 2) + ' -5 Z"/>';
      s += '<circle cx="' + f(x0 + w / 2) + '" cy="' + f(y0 + 7) + '" r="2.2" class="fab ln"/>';
    }
    return s;
  }

  function hemDetail(g, o) {
    if (o.fabric === 'ribana') return '';
    const y = g.L - 7;
    if (g.hem === 'curved') return '<path class="st" d="M ' + f(g.H - 0.3) + ' ' + f(y) + ' Q 0 ' + f(y + 15) + ' ' + f(-g.H + 0.3) + ' ' + f(y) + '"/>';
    return '<path class="st" d="M ' + f(g.H - 0.3) + ' ' + f(y) + ' L ' + f(-g.H + 0.3) + ' ' + f(y) + '"/>';
  }

  // Ankara: a wax-print motif of rings, leaves and dots, in colours that stand out from the ground.
  function ankaraTexture(id, ground) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16));
    const warm = r > 150 && g > 100 && b < 110 && r > b + 60;            // golds, oranges, terracottas
    const red = r > 140 && g < 110 && b < 110;
    const dark = luminance(ground) < 0.18;
    const a1 = warm ? '#1f5a8c' : '#e3a72f', a2 = red ? '#2f7a4f' : '#c2402e', ink = dark ? '#fbf4e4' : '#1b1a17';
    return '<pattern id="' + id + '" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="' + ground + '"/>'
      + '<circle cx="14" cy="14" r="8.5" fill="' + a1 + '" stroke="' + ink + '" stroke-width=".7"/><circle cx="14" cy="14" r="5.4" fill="' + ground + '" stroke="' + ink + '" stroke-width=".6"/>'
      + '<circle cx="14" cy="14" r="2.6" fill="' + a2 + '" stroke="' + ink + '" stroke-width=".5"/>'
      + '<g fill="' + a2 + '" stroke="' + ink + '" stroke-width=".5"><path d="M0 0q6 1 7 7-6-1-7-7Z"/><path d="M28 0q-6 1-7 7 6-1 7-7Z"/><path d="M0 28q6-1 7-7-6 1-7 7Z"/><path d="M28 28q-6-1-7-7 6 1 7 7Z"/></g>'
      + '<g fill="' + ink + '"><circle cx="14" cy="1.6" r=".9"/><circle cx="14" cy="26.4" r=".9"/><circle cx="1.6" cy="14" r=".9"/><circle cx="26.4" cy="14" r=".9"/></g>'
      + '<path d="M9 2.5h10M9 25.5h10" stroke="' + a1 + '" stroke-width="1.1" stroke-dasharray="1.6 1.2"/></pattern>';
  }

  function texture(o, id, c) {
    if (isSwatch(o.swatch)) return '<pattern id="' + id + '" width="44" height="44" patternUnits="userSpaceOnUse"><image href="' + o.swatch + '" width="44" height="44" preserveAspectRatio="xMidYMid slice"/></pattern>';
    if (o.fabric === 'ankara') return ankaraTexture(id, c.fill);
    if (o.fabric === 'ribana') return '<pattern id="' + id + '" width="3.2" height="10" patternUnits="userSpaceOnUse"><rect width="3.2" height="10" fill="' + c.fill + '"/><path d="M1.6 0V10" stroke="' + c.texture + '" stroke-width=".7"/></pattern>';
    if (o.fabric === 'pique') return '<pattern id="' + id + '" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="' + c.fill + '"/><circle cx="1" cy="1" r=".55" fill="' + c.texture + '"/><circle cx="3" cy="3" r=".55" fill="' + c.texture + '"/></pattern>';
    return '<pattern id="' + id + '" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="' + c.fill + '"/></pattern>';
  }

  // One garment view (front or back), centred on x = 0, as an SVG group body.
  function garment(o, g, side, c) {
    let s = sleeveParts(g, o, c, false) + sleeveParts(g, o, c, true);
    s += '<path class="fab ln" d="' + bodyPath(g, side) + '"/>';
    if (g.sleeve) { // the armhole seams, drawn over the body
      const a = g.arm, l = (p) => pt(P(-p.x, p.y));
      s += '<path class="ln" d="M ' + pt(a[0]) + ' C ' + pt(a[1]) + ' ' + pt(a[2]) + ' ' + pt(a[3]) + 'M ' + l(a[0]) + ' C ' + l(a[1]) + ' ' + l(a[2]) + ' ' + l(a[3]) + '"/>';
    }
    s += armholeTrim(g, o, false) + armholeTrim(g, o, true);
    s += neckDetail(g, o, side);
    s += hemDetail(g, o);
    if (side === 'front') s += pocketParts(g, o);
    return s;
  }

  function style(c, uid) {
    return '<style>.' + uid + ' .ln{stroke:' + c.line + ';stroke-width:1.25;stroke-linejoin:round;stroke-linecap:round}'
      + '.' + uid + ' .ln:not([fill]):not(.fab){fill:none}.' + uid + ' .fab{fill:url(#' + uid + '-fab)}'
      + '.' + uid + ' .thin{stroke-width:.8}.' + uid + ' .rib{fill:none;stroke:' + c.detail + ';stroke-width:.6}'
      + '.' + uid + ' .st{fill:none;stroke:' + c.detail + ';stroke-width:.7;stroke-dasharray:2.2 1.6}</style>';
  }

  /* The technical sketch: front and/or back flats. Returns { body, w, h } for embedding, or a full <svg> via sketchSVG. */
  function sketch(input, opts) {
    const o = normalise(input), g = geometry(o), c = colours(o);
    const uid = (opts && opts.uid) || 'tee';
    const view = (opts && opts.view) || o.view;
    const defs = '<defs>' + texture(o, uid + '-fab', c) + '</defs>' + style(c, uid);
    const wrap = (inner) => '<g class="' + uid + '" style="--inside:' + c.inside + '">' + inner + '</g>';
    const bx = g.box;
    if (view === 'front' || view === 'back') {
      const body = defs + wrap(garment(o, g, view, c));
      return { body, x: bx.x - 10, y: bx.y - 6, w: bx.w + 20, h: bx.h + 12 };
    }
    const k = 0.7, gap = 34;
    const backX = bx.w / 2 + gap + (bx.w * k) / 2;              // centre of the back view
    const backY = (bx.h + bx.y) * (1 - k);                        // bottoms aligned
    const body = defs + wrap(garment(o, g, 'front', c)) +
      '<g transform="translate(' + f(backX) + ' ' + f(backY) + ') scale(' + k + ')">' + wrap(garment(o, g, 'back', c)) + '</g>';
    return { body, x: bx.x - 10, y: bx.y - 6, w: bx.w + gap + bx.w * k + 20, h: bx.h + 12 };
  }
  function sketchSVG(input, opts) {
    const s = sketch(input, opts);
    const label = (opts && opts.label) || 'T-shirt technical sketch';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [s.x, s.y, s.w, s.h].map(f).join(' ') + '" role="img" aria-label="' + esc(label) + '">' + s.body + '</svg>';
  }

  /* ---------- the flat pattern ---------- */
  function pieces(input) {
    const o = normalise(input), g = geometry(o), list = [];
    const half = Math.max(g.C + 6, g.H + 4);
    const bodyPiece = (side) => {
      const nd = side === 'front' ? NECK[o.neckline].d + BAND + 1 : 9, isV = side === 'front' && NECK[o.neckline].v;
      const sh = P(g.S - 4, g.SY), ua = P(g.C + 6, g.AY), hm = P(g.H + 4, g.L);
      const neck = neckCurve(g.ns, nd, isV);
      const r = (p) => pt(p), l = (p) => pt(P(-p.x, p.y));
      let d = 'M ' + f(g.ns) + ' 0 L ' + r(sh) + ' C ' + f(sh.x - 10) + ' ' + f(g.SY + 34) + ' ' + f(sh.x - 8) + ' ' + f(g.AY - 8) + ' ' + r(ua) + ' L ' + r(hm);
      d += g.hem === 'curved' ? ' Q 0 ' + f(g.L + 13) + ' ' + l(hm) : ' L ' + l(hm);
      d += ' L ' + l(ua) + ' C ' + f(-(sh.x - 8)) + ' ' + f(g.AY - 8) + ' ' + f(-(sh.x - 10)) + ' ' + f(g.SY + 34) + ' ' + l(sh) + ' L ' + f(-g.ns) + ' 0 ' + neck.d + ' Z';
      return {
        slit: side === 'back' && keyhole(o) ? [nd, nd + 30] : null,
        id: side, name: side === 'front' ? 'Front' : 'Back', cut: 'Cut 1 on fold', path: d,
        box: { x: -half - 2, y: -2, w: half * 2 + 4, h: g.L + 16 },
        grain: [0, nd + (side === 'back' && keyhole(o) ? 46 : 22), g.L - 22], notches: [[g.H + 4 - 0.5, (g.AY + g.L) / 2, 'h'], [-(g.H + 4) + 0.5, (g.AY + g.L) / 2, 'h'], [0, g.L + (g.hem === 'curved' ? 13 / 2 : 0), 'v']],
        label: [0, (g.AY + g.L) / 2 - 10],
      };
    };
    list.push(bodyPiece('back'), bodyPiece('front'));
    const armLen = curveLen(g.armAt) * 2;   // front and back armholes
    if (g.sleeve) {
      const s = g.sleeve, sw = Math.max(armLen * 0.5, s.w + 6), ch = o.sleeve === 'cap' ? sw * 0.38 : sw * 0.5;
      const hw = o.sleeve === 'cap' ? sw * 0.82 : Math.min(sw - 2, s.w * 1.05);
      const L = ch + s.len * 0.82;
      const d = 'M ' + f(-sw) + ' ' + f(ch) + ' C ' + f(-sw * 0.55) + ' ' + f(ch * 0.92) + ' ' + f(-sw * 0.42) + ' 0 0 0 C ' + f(sw * 0.42) + ' 0 ' + f(sw * 0.55) + ' ' + f(ch * 0.92) + ' ' + f(sw) + ' ' + f(ch) + ' L ' + f(hw) + ' ' + f(L) + ' L ' + f(-hw) + ' ' + f(L) + ' Z';
      list.push({ id: 'sleeve', name: 'Sleeve', cut: 'Cut 2 (a pair)', path: d, box: { x: -sw - 2, y: -2, w: sw * 2 + 4, h: L + 4 },
        grain: [0, ch * 0.5 + 6, L - 10], notches: [[0, 0, 'v'], [-sw * 0.5, ch * 0.82, 'd'], [sw * 0.5, ch * 0.82, 'd']], label: [0, ch + (L - ch) / 2 - 4] });
      if (RIB[o.fabric] && o.sleeve !== 'cap') {
        const cw = hw * 2 * 0.9;
        list.push(strip('cuff', 'Cuff', 'Cut 2 in rib', cw, CUFF * 2));
      }
    } else {
      list.push(strip('binding', 'Armhole binding', RIB[o.fabric] ? 'Cut 2 in rib' : WOVEN[o.fabric] ? 'Cut 2 on the bias' : 'Cut 2 in self fabric', armLen * (WOVEN[o.fabric] ? 0.97 : 0.88), 14));
    }
    const neckLen = (curveLen(g.front.seam.at) + curveLen(g.back.seam.at)) * (RIB[o.fabric] ? 0.85 : WOVEN[o.fabric] ? 0.98 : 0.92);
    if (WOVEN[o.fabric]) list.push(strip('neckband', 'Neck binding', 'Cut 1 on the bias', neckLen, BAND * 2));
    else list.push(strip('neckband', 'Neckband', RIB[o.fabric] ? 'Cut 1 in rib' : 'Cut 1 in self fabric', neckLen, BAND * 2));
    if (keyhole(o)) list.push(strip('loop', 'Button loop', 'Cut 1 on the bias', 24, 6));
    if (o.pocket !== 'none') {
      const d = 'M -15 0 H 15 V 40 L 0 45 L -15 40 Z';
      list.push({ id: 'pocket', name: 'Pocket', cut: 'Cut 1', path: d, box: { x: -17, y: -2, w: 34, h: 49 }, grain: [0, 10, 34], notches: [[-15, 6, 'h'], [15, 6, 'h']], label: null });
      if (o.pocket === 'flap') list.push({ id: 'flap', name: 'Pocket flap', cut: 'Cut 2', path: 'M -16.5 0 H 16.5 V 9 L 0 14 L -16.5 9 Z', box: { x: -18.5, y: -2, w: 37, h: 18 }, grain: null, notches: [], label: null });
    }
    return list;
  }
  function strip(id, name, cut, w, h) {
    return { id, name, cut, path: 'M 0 0 H ' + f(w) + ' V ' + f(h) + ' H 0 Z', box: { x: -2, y: -2, w: w + 4, h: h + 4 }, grain: null,
      notches: [[w / 2, 0, 'v'], [w / 2, h, 'v']], fold: h, label: null, strip: true };
  }

  function pattern(input) {
    const list = pieces(input), pad = 22, gap = 26;
    const placed = [];
    // row 1: back and front side by side; then the rest, flowing left to right
    let x = pad, y = pad + 14, rowH = 0;
    const maxW = Math.max(560, list[0].box.w + list[1].box.w + gap + pad * 2);
    list.forEach((pc, i) => {
      if (i > 0 && (x + pc.box.w > maxW - pad || i === 2)) { x = pad; y += rowH + gap + 14; rowH = 0; }
      placed.push({ pc, dx: x - pc.box.x, dy: y - pc.box.y });
      x += pc.box.w + gap; rowH = Math.max(rowH, pc.box.h);
    });
    // stack the strips into the space beside the sleeve when there is room
    const W = maxW, H = y + rowH + pad;
    let s = '<defs><pattern id="gm" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#eceeef" stroke-width=".4"/></pattern>'
      + '<pattern id="gM" width="25" height="25" patternUnits="userSpaceOnUse"><rect width="25" height="25" fill="url(#gm)"/><path d="M25 0H0V25" fill="none" stroke="#d5d9dc" stroke-width=".6"/></pattern></defs>'
      + '<style>.pc .sa{fill:#fff;stroke:#8d9397;stroke-width:6;stroke-linejoin:round}.pc .sa2{fill:none;stroke:#fff;stroke-width:4.2;stroke-linejoin:round}'
      + '.pc .cut{fill:none;stroke:#8d9397;stroke-width:.0}.pc .gr{fill:none;stroke:#2350c8;stroke-width:.8}.pc .nt{fill:none;stroke:#c2412d;stroke-width:1.1}'
      + '.pc .fold{fill:none;stroke:#8d9397;stroke-width:.7;stroke-dasharray:3 2}.pc text{font-family:Inter,Segoe UI,Arial,sans-serif;fill:#3d4246;text-anchor:middle}</style>'
      + '<rect width="' + f(W) + '" height="' + f(H) + '" fill="url(#gM)"/>';
    placed.forEach(({ pc, dx, dy }) => {
      s += '<g class="pc" transform="translate(' + f(dx) + ' ' + f(dy) + ')">';
      s += '<path class="sa" d="' + pc.path + '"/><path class="sa2" d="' + pc.path + '"/>';
      if (pc.slit) s += '<path class="nt" d="M 0 ' + f(pc.slit[0]) + ' V ' + f(pc.slit[1]) + '"/><text x="4" y="' + f(pc.slit[1] - 4) + '" font-size="5.5" text-anchor="start" fill="#c2412d">keyhole slit</text>';
      if (pc.fold) s += '<path class="fold" d="M 0 ' + f(pc.fold / 2) + ' H ' + f(pc.box.w - 4) + '"/>';
      if (pc.grain) {
        const [gx, y1, y2] = pc.grain;
        s += '<path class="gr" d="M ' + f(gx) + ' ' + f(y1) + ' V ' + f(y2) + ' M ' + f(gx - 2.5) + ' ' + f(y1 + 4.5) + ' L ' + f(gx) + ' ' + f(y1) + ' L ' + f(gx + 2.5) + ' ' + f(y1 + 4.5) + ' M ' + f(gx - 2.5) + ' ' + f(y2 - 4.5) + ' L ' + f(gx) + ' ' + f(y2) + ' L ' + f(gx + 2.5) + ' ' + f(y2 - 4.5) + '"/>';
      }
      pc.notches.forEach(([nx, ny, k]) => {
        const d = k === 'h' ? 'M ' + f(nx - 3) + ' ' + f(ny) + ' h 6' : k === 'v' ? 'M ' + f(nx) + ' ' + f(ny - 3) + ' v 6' : 'M ' + f(nx - 2.2) + ' ' + f(ny - 2.2) + ' l 4.4 4.4';
        s += '<path class="nt" d="' + d + '"/>';
      });
      const lx = pc.label ? pc.label[0] : pc.box.x + pc.box.w / 2, ly = pc.label ? pc.label[1] : pc.box.y + pc.box.h + 11;
      if (pc.strip || !pc.label) s += '<text x="' + f(lx) + '" y="' + f(ly) + '" font-size="6.5" font-weight="600">' + esc(pc.name) + ' <tspan font-weight="400" fill="#7a7f83">· ' + esc(pc.cut) + '</tspan></text>';
      else s += '<text x="' + f(lx) + '" y="' + f(ly) + '" font-size="9" font-weight="700">' + esc(pc.name.toUpperCase()) + '</text><text x="' + f(lx) + '" y="' + f(ly + 10) + '" font-size="6.5" fill="#7a7f83">' + esc(pc.cut) + '</text>';
      s += '</g>';
    });
    return { body: s, w: W, h: H, count: list.length };
  }
  function patternSVG(input) {
    const p = pattern(input);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + f(p.w) + ' ' + f(p.h) + '" role="img" aria-label="Flat pattern pieces">' + p.body + '</svg>';
  }

  /* ---------- the specification ---------- */
  function spec(input) {
    const o = normalise(input);
    return [
      ['Silhouette', pick(OPTIONS.silhouette, o.silhouette).label],
      ['Neckline', pick(OPTIONS.neckline, o.neckline).label + (RIB[o.fabric] ? ', rib band' : WOVEN[o.fabric] ? ', bias-bound' + (keyhole(o) ? ', back keyhole' : '') : ', self band')],
      ['Sleeve', pick(OPTIONS.sleeve, o.sleeve).label + (o.sleeve === 'none' ? (WOVEN[o.fabric] ? ', bias-bound armholes' : '') : RIB[o.fabric] && o.sleeve !== 'cap' ? ', rib cuff' : ', hemmed')],
      ['Pocket', pick(OPTIONS.pocket, o.pocket).label],
      ['Fabric', o.fabric === 'ankara' ? 'Ankara (wax print)' : pick(OPTIONS.fabric, o.fabric).label],
      ['Colour', o.swatch ? 'From your photo' : (OPTIONS.color.find((c) => c.id.toLowerCase() === o.color.toLowerCase()) || { label: o.color.toUpperCase() }).label],
      ['Hem', BODY[o.silhouette].hem === 'curved' ? 'Curved' : 'Straight'],
    ];
  }

  /* A single document for download: title, specification line, sketch and pattern. */
  function documentSVG(input) {
    const o = normalise(input), sk = sketch(o, { uid: 'doc' }), pt2 = pattern(o);
    const W = 760, pad = 32, innerW = W - pad * 2;
    const skScale = Math.min(innerW / sk.w, 380 / sk.h), skH = sk.h * skScale;
    const ptScale = innerW / pt2.w, ptH = pt2.h * ptScale;
    const y1 = 96, y2 = y1 + skH + 56, H = y2 + ptH + pad;
    const line = spec(o).map(([k, v]) => k + ': ' + v).join('   ·   ');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + f(H) + '" width="' + W + '" height="' + f(H) + '">'
      + '<rect width="' + W + '" height="' + f(H) + '" fill="#ffffff"/>'
      + '<g font-family="Inter,Segoe UI,Arial,sans-serif" fill="#26292c"><text x="' + pad + '" y="46" font-size="22" font-weight="700">T-shirt · technical sketch and flat pattern</text>'
      + '<text x="' + pad + '" y="70" font-size="11" fill="#6c665c">' + esc(line) + '</text>'
      + '<text x="' + pad + '" y="' + (y1 - 8) + '" font-size="11" font-weight="700" letter-spacing="1.4">TECHNICAL SKETCH</text>'
      + '<text x="' + pad + '" y="' + f(y2 - 8) + '" font-size="11" font-weight="700" letter-spacing="1.4">FLAT PATTERN</text></g>'
      + '<svg x="' + pad + '" y="' + y1 + '" width="' + innerW + '" height="' + f(skH) + '" viewBox="' + [sk.x, sk.y, sk.w, sk.h].map(f).join(' ') + '">' + sk.body + '</svg>'
      + '<svg x="' + pad + '" y="' + f(y2) + '" width="' + innerW + '" height="' + f(ptH) + '" viewBox="0 0 ' + f(pt2.w) + ' ' + f(pt2.h) + '">' + pt2.body + '</svg>'
      + '</svg>';
  }

  const api = { isSwatch, OPTIONS, DEFAULTS, normalise, geometry, sketch, sketchSVG, pattern, patternSVG, pieces, spec, documentSVG, luminance };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Tee = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
