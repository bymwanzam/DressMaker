/* Ayinke Fashion drafting engine.
 * All lengths are centimetres. x grows to the right, y grows downward.
 * Blocks follow the published proportional methods of Winifred Aldrich
 * (Metric Pattern Cutting for Women's Wear / for Menswear), simplified where
 * noted in the comments. Every function here is pure, so the same code runs
 * in the browser and in Node tests.
 */
(function (root) {
  'use strict';

  /* ---------- geometry helpers ---------- */
  const P = (x, y) => ({ x, y });
  const add = (a, b) => P(a.x + b.x, a.y + b.y);
  const sub = (a, b) => P(a.x - b.x, a.y - b.y);
  const mul = (a, k) => P(a.x * k, a.y * k);
  const len = (a) => Math.hypot(a.x, a.y);
  const dist = (a, b) => len(sub(a, b));
  const unit = (a) => { const l = len(a) || 1; return P(a.x / l, a.y / l); };
  const lerp = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rotate = (p, c, ang) => {
    const dx = p.x - c.x, dy = p.y - c.y, cs = Math.cos(ang), sn = Math.sin(ang);
    return P(c.x + dx * cs - dy * sn, c.y + dx * sn + dy * cs);
  };
  const angleOf = (v) => Math.atan2(v.y, v.x);

  function bezier(p0, p1, p2, p3, n) {
    n = n || 24;
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push(P(
        u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
        u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y));
    }
    return out;
  }

  // Centripetal-free uniform Catmull-Rom through pts; pre/post are phantom points.
  function spline(pts, pre, post, n) {
    n = n || 14;
    const all = [pre || sub(mul(pts[0], 2), pts[1]), ...pts, post || sub(mul(pts[pts.length - 1], 2), pts[pts.length - 2])];
    const out = [pts[0]];
    for (let i = 1; i < all.length - 2; i++) {
      const p0 = all[i - 1], p1 = all[i], p2 = all[i + 1], p3 = all[i + 2];
      const c1 = add(p1, mul(sub(p2, p0), 1 / 6));
      const c2 = sub(p2, mul(sub(p3, p1), 1 / 6));
      out.push(...bezier(p1, c1, c2, p2, n).slice(1));
    }
    return out;
  }

  const line = (a, b) => [a, b];
  function polyLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]); return s; }
  function at(pts, s) { // point and unit tangent at arc length s
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = dist(pts[i - 1], pts[i]);
      if (acc + d >= s || i === pts.length - 1) {
        const t = d ? clamp((s - acc) / d, 0, 1) : 0;
        return { p: lerp(pts[i - 1], pts[i], t), t: unit(sub(pts[i], pts[i - 1])) };
      }
      acc += d;
    }
    return { p: pts[0], t: P(1, 0) };
  }
  // split polyline at arc length s
  function splitAt(pts, s) {
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = dist(pts[i - 1], pts[i]);
      if (acc + d >= s) {
        const q = lerp(pts[i - 1], pts[i], d ? (s - acc) / d : 0);
        return [[...pts.slice(0, i), q], [q, ...pts.slice(i)]];
      }
      acc += d;
    }
    return [pts.slice(), [pts[pts.length - 1]]];
  }
  const rev = (pts) => pts.slice().reverse();
  // y of a polyline at a given x (first crossing), used for dart legs on curved edges
  function yAtX(pts, x) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
    }
    return pts[0].y;
  }
  // first crossing of polyline with horizontal y
  function xAtY(pts, y) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return { x: a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y), i };
    }
    return null;
  }

  /* ---------- piece builder ---------- */
  function piece(id, name, cut) {
    return { id, name, cut, edges: [], darts: [], lines: [], notches: [], grain: null, notes: [] };
  }
  function edge(pc, pts, kind, label) { pc.edges.push({ pts, kind: kind || 'seam', label }); return pts; }
  function notch(pc, pts, s, count) { pc.notches.push({ p: at(pts, s).p, count: count || 1 }); }
  function outline(pc) {
    const out = [];
    pc.edges.forEach((e) => { e.pts.forEach((p, i) => { if (i === 0 && out.length) return; out.push(p); }); });
    if (out.length > 1 && dist(out[0], out[out.length - 1]) < 1e-6) out.pop();
    return out;
  }
  function signedArea(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; } return a / 2; }

  // Offset the outline outward with a per-edge allowance (0 on folds).
  function offsetOutline(pc, sa, hem) {
    const pts = [], al = [];
    pc.edges.forEach((e) => {
      const a = e.kind === 'fold' ? 0 : e.kind === 'hem' ? hem : e.kind === 'narrowhem' ? Math.min(hem, 1) : e.kind === 'none' ? 0 : sa;
      for (let i = 0; i < e.pts.length - 1; i++) {
        if (dist(e.pts[i], e.pts[i + 1]) < 1e-4) continue;
        pts.push(e.pts[i]); al.push(a);
      }
    });
    const n = pts.length, sgn = signedArea(pts) > 0 ? 1 : -1, out = [];
    const nrm = (d) => sgn > 0 ? P(d.y, -d.x) : P(-d.y, d.x);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      const d0 = unit(sub(p1, p0)), d1 = unit(sub(p2, p1));
      const a0 = al[(i - 1 + n) % n], a1 = al[i];
      const n0 = nrm(d0), n1 = nrm(d1);
      const A = add(p1, mul(n0, a0)), B = add(p1, mul(n1, a1));
      const cr = d0.x * d1.y - d0.y * d1.x;
      if (Math.abs(cr) < 0.02) { out.push(lerp(A, B, 0.5)); continue; }
      // intersect A + d0*t with B + d1*u
      const t = ((B.x - A.x) * d1.y - (B.y - A.y) * d1.x) / cr;
      const X = add(A, mul(d0, t));
      const lim = 2.5 * Math.max(a0, a1, 0.3);
      if (dist(X, p1) > lim) { out.push(A, B); } else out.push(X);
    }
    return out;
  }

  /* ---------- women's bodice block (after Aldrich, tailored/close-fitting bodice) ---------- */
  function draftBodice(m, o) {
    const e = o.bustEase / 2;                       // half-body ease at bust
    const dart = Math.max(4, 7 + 0.15 * (m.bust - 88)); // bust dart: 7 cm at 88 bust, 0.6 per 4 cm
    const yA = 1.5, yB = yA + m.armDepth + 0.5, Cx = m.bust / 2 + e;
    const raise = m.bust > 92 ? (m.bust - 92) / 8 : 0;
    const Dy = -raise;
    const G = P(m.neck / 5 - 0.2, 0);
    const yH = yA + m.armDepth / 5 - 0.7;
    const SLb = m.shoulder + 1;                     // back shoulder includes a 1 cm dart
    if (SLb <= yH) throw new Error('Shoulder length is too short for this armhole depth.');
    const I = P(G.x + Math.sqrt(SLb * SLb - yH * yH), yH);
    const u = unit(sub(I, G)), J = lerp(G, I, 0.5);
    const d1 = sub(J, mul(u, 0.5)), d2 = add(J, mul(u, 0.5)), K = P(J.x - 1, J.y + 5);
    const Lx = m.backWidth / 2 + 0.5, L = P(Lx, yB), Nn = P(Lx, (yH + yB) / 2 + 0.5);
    const Tx = Cx - (m.chest / 2 + dart / 2);
    const Z = P((Lx + Tx) / 2, yB);
    const dg = m.bust <= 82 ? [2.25, 1.75] : m.bust <= 94 ? [2.5, 2] : m.bust <= 107 ? [3, 2.5] : [3.5, 3];
    const Ld = P(Lx + dg[0] * 0.7071, yB - dg[0] * 0.7071), Td = P(Tx - dg[1] * 0.7071, yB - dg[1] * 0.7071);
    const Y = P(Tx, yB - m.armDepth / 3);
    const fw = m.neck / 5 - 0.7, fd = m.neck / 5 + 0.5;
    const R = P(Cx - fw, Dy), W = P(R.x - dart, Dy);
    const yX = yH + 1.5;
    const sh2 = m.shoulder * m.shoulder - (yX - Dy) * (yX - Dy);
    if (sh2 <= 0) throw new Error('Shoulder length is too short for the front shoulder slope.');
    const X = P(W.x - Math.sqrt(sh2), yX);
    const BP = P((Cx + Tx) / 2, yB + 2.5);
    if (Tx <= Lx + 1) throw new Error('Back width plus chest width is too large for this bust: check those two measurements.');

    // waist suppression
    const NW = m.napeToWaist;
    const Th = m.waist / 2 + o.waistEase / 2;
    const backT = Th * 0.485, frontT = Th - backT;
    const bs = Z.x - backT, fs = (Cx - Z.x) - frontT;
    let s = Math.min(bs, fs);
    s = s > 0 ? Math.min(s * 0.4, 3) : s;
    let bd = bs - s, fdw = fs - s, sb = s, sf = s;
    if (bd > 4) { sb += bd - 4; bd = 4; }
    if (fdw > 5) { sf += fdw - 5; fdw = 5; }
    if (bd < 0.5) { sb += bd; bd = 0; }
    if (fdw < 0.5) { sf += fdw; fdw = 0; }
    const drop = m.bust < 88 ? 0.5 : m.bust < 100 ? 1 : 1.5;
    const AAb = P(Z.x - sb, NW), AAf = P(Z.x + sf, NW), CFw = P(Cx, NW + drop), CBw = P(0, NW);

    // front armhole and side, then rotate shoulder dart to the side seam
    let fArm = spline([X, Y, Td, Z], null, add(Z, P(-3, 0.15)));
    const sideDir = unit(sub(AAf, Z));
    const Zs = add(Z, mul(sideDir, Math.min(6, dist(Z, AAf) * 0.35)));
    const ang = angleOf(sub(R, BP)) - angleOf(sub(W, BP));
    const rot = (p) => rotate(p, BP, ang);
    fArm = fArm.map(rot);
    const Wr = rot(W), Xr = rot(X), Zr = rot(Z), Zsr = rot(Zs);
    const sideApex = add(BP, mul(unit(sub(lerp(Zs, Zsr, 0.5), BP)), 2.5));

    // back armhole
    const bArm = spline([I, Nn, Ld, Z], add(I, mul(unit(P(-u.y, u.x)), -2)), add(Z, P(3, 0.15)));

    // necklines
    const nl = o.neckline || 'round';
    const widen = nl === 'scoop' ? 2 : nl === 'v' ? 1 : nl === 'boat' ? 3.5 : 0;
    const fLow = nl === 'scoop' ? 5 : nl === 'v' ? 10 : nl === 'boat' ? -2 : 0;
    const bLow = nl === 'scoop' ? 1.5 : nl === 'v' ? 0.5 : nl === 'boat' ? 0.5 : 0;
    const Bn = add(G, mul(u, Math.min(widen, dist(G, d1) - 1)));
    const vF = unit(sub(Xr, Wr));
    const Fn = add(Wr, mul(vF, widen));
    const A2 = P(0, yA + bLow), S2 = P(Cx, Dy + fd + fLow);
    const nB = P(u.y, -u.x); // perpendicular to back shoulder pointing up
    const bNeck = bezier(A2, P(Bn.x * 0.5, A2.y), add(Bn, mul(nB, -Math.max(0.4, (A2.y - Bn.y) * 0.5))), Bn, 20);
    let fNeck;
    if (nl === 'v') fNeck = bezier(Fn, lerp(Fn, S2, 0.35), lerp(Fn, S2, 0.7), S2, 12);
    else {
      const nF = P(-vF.y, vF.x).y > 0 ? P(-vF.y, vF.x) : P(vF.y, -vF.x); // perpendicular pointing down
      const k = Math.max(0.6, (S2.y - Fn.y) * 0.5);
      fNeck = bezier(Fn, add(Fn, mul(nF, k)), P(Cx - (Cx - Fn.x) * 0.55, S2.y), S2, 24);
    }

    // waist lines
    const fWaist = bezier(AAf, lerp(AAf, CFw, 0.35), P(Cx - (Cx - AAf.x) * 0.3, CFw.y), CFw, 20);

    /* back piece */
    const back = piece('bodice-back', 'Bodice back', o.backFold ? 'Cut 1 on fold' : 'Cut 2');
    edge(back, bNeck, 'seam');
    edge(back, [Bn, d1, d2, I], 'seam');
    edge(back, bArm, 'seam');
    edge(back, line(Z, AAb), 'seam');
    edge(back, line(AAb, CBw), o.bodiceHem ? 'hem' : 'seam');
    edge(back, line(CBw, A2), o.backFold ? 'fold' : 'seam');
    back.darts.push({ a: d1, b: d2, apex: K });
    const bdx = Lx / 2;
    if (bd > 0) back.darts.push({ a: P(bdx - bd / 2, NW), b: P(bdx + bd / 2, NW), apex: P(bdx, yB + 2) });
    back.grain = { a: P(Lx * 0.2, yB - 6), b: P(Lx * 0.2, NW - 3) };
    const backAH = polyLen(bArm);
    notch(back, bArm, backAH * 0.6, 2); // double notch: back armhole, measured from shoulder
    back.notches.push({ p: lerp(CBw, A2, (NW - yB) / (NW - A2.y)), count: 1 });
    back.labels = { at: P(Lx * 0.55, yB - 6.5) };
    if (!o.backFold) back.notes.push('Centre back seam: zip opening');

    /* front piece */
    const front = piece('bodice-front', 'Bodice front', 'Cut 1 on fold');
    edge(front, fNeck, 'seam');
    edge(front, line(S2, CFw), 'fold');
    edge(front, rev(fWaist), o.bodiceHem ? 'hem' : 'seam');
    edge(front, line(AAf, Zs), 'seam');
    edge(front, line(Zs, Zsr), 'seam');
    edge(front, line(Zsr, Zr), 'seam');
    const fArmR = rev(fArm);
    edge(front, fArmR, 'seam');
    edge(front, line(Xr, Fn), 'seam');
    front.darts.push({ a: Zs, b: Zsr, apex: sideApex });
    if (fdw > 0) {
      const y1 = yAtX(fWaist, BP.x - fdw / 2), y2 = yAtX(fWaist, BP.x + fdw / 2);
      front.darts.push({ a: P(BP.x - fdw / 2, y1), b: P(BP.x + fdw / 2, y2), apex: P(BP.x, BP.y + 2.5) });
    }
    front.grain = { a: P(Cx - 5, S2.y + 4), b: P(Cx - 5, NW - 3) };
    const frontAH = polyLen(fArm);
    notch(front, fArmR, frontAH * 0.35, 1); // single notch measured from underarm
    front.marks = [{ p: BP, label: 'BP' }];
    front.labels = { at: P((Tx + Cx) / 2 - 2, yB - 6) };

    return {
      back, front, backAH, frontAH,
      backNotch: backAH * 0.6, frontNotch: frontAH * 0.35,
      backDepth: Z.y - I.y, frontDepth: Zr.y - Xr.y,
      backT, frontT, waistBack: AAb.x - bd, waistFront: polyLen(fWaist) - fdw,
      sideBack: dist(Z, AAb), sideFront: dist(Zr, Zsr) + dist(Zs, AAf),
      shoulderBack: dist(Bn, d1) + dist(d2, I), shoulderFront: dist(Xr, Fn),
      backDartX: bdx, frontDartFromCF: Cx - BP.x, finishedBust: m.bust + o.bustEase,
      dart, NW, Cx, yB, BP, I, Xr, Zr, Z
    };
  }

  /* ---------- one-piece set-in sleeve, crown matched to the armhole ---------- */
  function capPoints(w, h, back) { // back on the left (x<0), front on the right
    const bu = P(-w, h), fu = P(w, h), top = P(0, 0);
    const offAt = (a, b, t, d) => { const q = lerp(a, b, t), v = unit(sub(b, a)); let n = P(-v.y, v.x); if (n.y > 0) n = mul(n, -1); return add(q, mul(n, d)); };
    const k = h / 15; // scale the shaping with crown height
    const pts = back
      ? [bu, offAt(bu, top, 0.25, -0.4 * k), offAt(bu, top, 0.62, 1.5 * k), top, offAt(fu, top, 0.62, 1.9 * k), offAt(fu, top, 0.28, -1.1 * k), fu]
      : null;
    return spline(pts, add(bu, P(-2.5, 0.2)), add(fu, P(2.5, 0.2)), 16);
  }
  function draftSleeve(spec) {
    const AH = spec.backAH + spec.frontAH, target = AH + spec.ease;
    let h = spec.capHeight, w;
    const lenFor = (ww, hh) => polyLen(capPoints(ww, hh, true));
    const solveW = (hh) => { let lo = 3, hi = 60; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (lenFor(mid, hh) < target) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    w = solveW(h);
    if (2 * w < spec.minBicep) {
      w = spec.minBicep / 2;
      let lo = 1, hi = 30;
      for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (lenFor(w, mid) < target) lo = mid; else hi = mid; }
      h = (lo + hi) / 2;
      if (lenFor(w, h) < target - 0.3) { h = 1; }
    }
    const cap = capPoints(w, h, true);
    const capLen = polyLen(cap);
    const L = Math.max(spec.length, h + 3);
    const hw = Math.min(w, spec.hemHalf);
    const pc = piece('sleeve', spec.name || 'Sleeve', 'Cut 2 (a pair)');
    const bu = cap[0], fu = cap[cap.length - 1];
    edge(pc, cap, 'seam');
    edge(pc, line(fu, P(hw, L)), 'seam');
    edge(pc, line(P(hw, L), P(-hw, L)), spec.cuff ? 'seam' : 'hem');
    edge(pc, line(P(-hw, L), bu), 'seam');
    // notches: shared ease spread evenly
    const k = capLen / AH;
    // from back underarm along the cap
    notch(pc, cap, (spec.backAH - spec.backNotchFromShoulder) * k, 2);
    const shoulderS = spec.backAH * k;
    pc.notches.push({ p: at(cap, shoulderS).p, count: 1 });
    notch(pc, cap, capLen - spec.frontNotch * k, 1);
    pc.grain = { a: P(0, h * 0.3), b: P(0, L - 2) };
    pc.lines.push({ pts: [P(-w, h), P(w, h)], dash: 'dot', label: 'Bicep line' });
    if (L > h + 30) pc.lines.push({ pts: [P(-w + (w - hw) * 0.55, h + (L - h) * 0.5), P(w - (w - hw) * 0.55, h + (L - h) * 0.5)], dash: 'dot', label: 'Elbow line' });
    if (spec.placket) {
      const px = -hw + (2 * hw) * 0.25;
      pc.lines.push({ pts: [P(px, L), P(px, L - spec.placket)], dash: 'solid', label: 'Slit' });
      const pleat1 = px + 2.5, pleat2 = px + 6;
      [pleat1, pleat2].forEach((x) => pc.lines.push({ pts: [P(x, L), P(x, L - 2)], dash: 'solid' }));
      pc.notes.push('Two 1.25 cm pleats at the cuff, folded toward the slit');
    }
    pc.labels = { at: P(w * 0.45, h + Math.min(4, (L - h) * 0.3)) };
    return { piece: pc, bicep: 2 * w, capHeight: h, capLen, ease: capLen - AH, length: L, hem: 2 * hw };
  }

  /* ---------- skirt block (after Aldrich, straight skirt) ---------- */
  function draftSkirt(m, o, fit) {
    const WH = m.waistToHip, Lk = o.length;
    const backHip = m.hip / 4 + o.hipEase / 2, frontHip = m.hip / 4, hipHalf = backHip + frontHip;
    const backT = fit.backT, frontT = fit.frontT;
    const bsS = backHip - backT, fsS = frontHip - frontT;
    let bD = clamp(0.52 * bsS, 0, o.singleBackDart ? 3.5 : 5), fD = clamp(0.32 * fsS, 0, 3.5);
    if (bD < 0.6) bD = 0; if (fD < 0.6) fD = 0;
    const sb = bsS - bD, sf = fsS - fD;
    const rB = clamp(sb / 3, 0, 1.5), rF = clamp(sf / 3, 0, 1.5);
    const style = o.style || 'straight';
    const flare = style === 'aline' ? Math.max(3, Lk * 0.1) : style === 'pencil' ? -Math.min(3, Lk * 0.04) : 0;
    const hemRaise = style === 'aline' ? flare * 0.18 : 0;
    const dS = WH / 20.6;

    const P10 = P(backHip - sb, -rB), P7 = P(backHip, WH), P8 = P(backHip + flare, Lk - hemRaise);
    const P16 = P(backHip + sf, -rF), CFt = P(hipHalf, 0), CFh = P(hipHalf, Lk), CBt = P(0, 0), CBh = P(0, Lk);
    const bWaist = bezier(CBt, P(P10.x * 0.45, 0), P(P10.x * 0.8, P10.y * 0.6), P10, 24);
    const fWaist = bezier(P16, P(P16.x + (hipHalf - P16.x) * 0.2, P16.y * 0.6), P(P16.x + (hipHalf - P16.x) * 0.55, 0), CFt, 24);
    const bHip = bezier(P10, P(P10.x + (P7.x - P10.x) * 0.75 + 0.3, P10.y + WH * 0.3), P(P7.x, P7.y - WH * 0.35), P7, 20);
    const fHip = bezier(P16, P(P16.x - (P16.x - P7.x) * 0.75 - 0.3, P16.y + WH * 0.3), P(P7.x, P7.y - WH * 0.35), P7, 20);
    const bHem = bezier(P8, P(P8.x - (P8.x) * 0.3, Lk), P(P8.x * 0.3, Lk), CBh, 20);
    const P8f = P(backHip - flare, Lk - hemRaise);
    const fHem = bezier(CFh, P(hipHalf - (hipHalf - P8f.x) * 0.3, Lk), P(P8f.x + (hipHalf - P8f.x) * 0.3, Lk), P8f, 20);

    const back = piece('skirt-back', o.dress ? 'Skirt back' : 'Skirt back', 'Cut 2');
    edge(back, bWaist, 'seam'); edge(back, bHip, 'seam'); edge(back, line(P7, P8), 'seam'); edge(back, bHem, 'hem'); edge(back, line(CBh, CBt), 'seam');
    const bDarts = [];
    if (bD > 0) {
      if (o.singleBackDart || bD < 2) bDarts.push({ x: o.backDartX != null ? o.backDartX : P10.x / 2, w: bD, l: 13 * dS });
      else bDarts.push({ x: P10.x / 3, w: bD / 2, l: 14 * dS }, { x: P10.x * 2 / 3, w: bD / 2, l: 12.5 * dS });
    }
    bDarts.forEach((d) => back.darts.push({ a: P(d.x - d.w / 2, yAtX(bWaist, d.x - d.w / 2)), b: P(d.x + d.w / 2, yAtX(bWaist, d.x + d.w / 2)), apex: P(d.x, yAtX(bWaist, d.x) + d.l) }));
    const fDx = o.frontDartFromCF != null ? hipHalf - o.frontDartFromCF : hipHalf - (hipHalf - P16.x) / 3;
    const front = piece('skirt-front', 'Skirt front', 'Cut 1 on fold');
    edge(front, fWaist, 'seam'); edge(front, line(CFt, CFh), 'fold'); edge(front, fHem, 'hem'); edge(front, line(P8f, P7), 'seam'); edge(front, rev(fHip), 'seam');
    if (fD > 0) front.darts.push({ a: P(fDx - fD / 2, yAtX(fWaist, fDx - fD / 2)), b: P(fDx + fD / 2, yAtX(fWaist, fDx + fD / 2)), apex: P(fDx, yAtX(fWaist, fDx) + 10 * dS) });
    back.grain = { a: P(backHip * 0.45, WH * 0.6), b: P(backHip * 0.45, Lk - 6) };
    front.grain = { a: P(hipHalf - frontHip * 0.45, WH * 0.6), b: P(hipHalf - frontHip * 0.45, Lk - 6) };
    back.lines.push({ pts: [P(0, WH), P(backHip, WH)], dash: 'dot', label: 'Hip line' });
    front.lines.push({ pts: [P(backHip, WH), P(hipHalf, WH)], dash: 'dot', label: 'Hip line' });
    back.notches.push({ p: P(0, WH + (o.dress ? -2 : 0)), count: 1 });
    notch(back, bHip, polyLen(bHip) * 0.55, 2);
    notch(front, fHip, polyLen(fHip) * 0.55, 1);
    if (style !== 'aline' && Lk > WH + 25) {
      back.lines.push({ pts: [P(0.0, Lk), P(0.0, Lk - Math.min(20, (Lk - WH) * 0.35))], dash: 'solid', label: 'Slit' });
      back.notes.push('Back slit: open the centre back seam from the hem to the mark');
      back.notches.push({ p: P(0, Lk - Math.min(20, (Lk - WH) * 0.35)), count: 1 });
    }
    back.notes.push(o.dress ? 'Centre back seam: zip runs up into the bodice' : 'Centre back seam: zip to the hip notch');
    back.labels = { at: P(backHip * 0.45, WH + 4) };
    front.labels = { at: P(hipHalf - frontHip * 0.5, WH + 4) };

    const out = { back, front, hipFinished: 2 * hipHalf, waistBack: polyLen(bWaist) - bD, waistFront: polyLen(fWaist) - fD, hem: 2 * (P8.x + hipHalf - P8f.x), sideBack: polyLen(bHip) + dist(P7, P8), sideFront: polyLen(fHip) + dist(P7, P8f) };
    if (!o.dress) {
      const WBL = 2 * (out.waistBack + out.waistFront) + 3, WBH = 3;
      const wb = piece('waistband', 'Waistband', 'Cut 1 (+ interfacing)');
      const a = P(0, 0), b = P(WBL, 0), c = P(WBL, 2 * WBH), d = P(0, 2 * WBH);
      edge(wb, line(a, b)); edge(wb, line(b, c)); edge(wb, line(c, d)); edge(wb, line(d, a));
      wb.lines.push({ pts: [P(0, WBH), P(WBL, WBH)], dash: 'dash', label: 'Fold' });
      const half = (WBL - 3) / 2;
      [out.waistBack, half, half + out.waistFront].forEach((x) => wb.notches.push({ p: P(x, 0), count: 1 }));
      wb.notches.push({ p: P(WBL - 3, 0), count: 2 });
      wb.grain = { a: P(WBL * 0.2, WBH * 0.5), b: P(WBL * 0.2 + 20, WBH * 0.5) };
      wb.labels = { at: P(WBL * 0.45, WBH * 0.5), small: true };
      wb.notes.push('3 cm underlap at the back end');
      out.waistband = wb;
    }
    return out;
  }

  /* ---------- circular peplum (kaba-style top) ---------- */
  function draftPeplum(backT, frontT, depth, fullness) {
    const total = 2 * (backT + frontT);
    const r = total / (fullness === 'half' ? Math.PI : 2 * Math.PI);
    const mk = (id, name, cut, arcLen, foldKind) => {
      const a = arcLen / r, pc = piece(id, name, cut), n = 40;
      const inner = [], outer = [];
      for (let i = 0; i <= n; i++) { const t = a * i / n; inner.push(P(r * Math.sin(t), r * Math.cos(t))); outer.push(P((r + depth) * Math.sin(t), (r + depth) * Math.cos(t))); }
      edge(pc, line(P(0, r + depth), P(0, r)), foldKind);
      edge(pc, inner, 'seam');
      edge(pc, line(inner[n], outer[n]), 'seam');
      edge(pc, rev(outer), 'narrowhem');
      pc.grain = { a: P(3, r + 2), b: P(3, r + depth - 2) };
      pc.labels = { at: P((r + depth * 0.5) * Math.sin(a * 0.55), (r + depth * 0.5) * Math.cos(a * 0.55)), small: true };
      return pc;
    };
    return {
      front: mk('peplum-front', 'Peplum front', 'Cut 1 on fold', frontT, 'fold'),
      back: mk('peplum-back', 'Peplum back', 'Cut 2', backT, 'seam'), radius: r
    };
  }

  /* ---------- men's shirt (after Aldrich's classic shirt block, simplified) ---------- */
  function draftShirt(m, o) {
    const E = o.chestEase, half = m.chest / 2 + E / 2;
    const Gx = m.neck / 5 - 0.5, rise = 2, ND = m.neck / 5 + 0.5;
    const yS = rise + m.scyeDepth + 1.5;                 // scye line
    const backW = half / 2 + 1, frontW = half / 2 - 1;
    const Lx = m.halfBack + 1;
    const Pb = P(Lx + 1.5, 4.5), G = P(Gx, 0), O = P(0, rise);
    const SLb = dist(G, Pb);
    const Zb = P(backW, yS);
    const bArm = spline([Pb, P(Lx, yS - (yS - Pb.y) * 0.45), P(Lx + 1.8, yS - 1.8), Zb], null, add(Zb, P(3, 0.1)));
    const Lsh = m.shirtLength, tail = 6;
    let waistIn = 0;
    if (o.fit === 'slim' && m.waist) waistIn = clamp(((m.chest - m.waist) / 2) / 4, 0, 2.5);
    const yW = m.napeToWaist + 1;
    const sideB = [Zb, P(backW - waistIn, yW), P(backW - waistIn * 0.4, Lsh - tail)];
    const pleat = o.pleat ? 2 : 0;
    const yoke = 7.5;
    // back neck
    const bNeck = bezier(O, P(Gx * 0.5, rise), P(Gx - 0.3, rise * 0.5), G, 16);
    // back yoke split
    const cut = xAtY(bArm, yoke);
    const yokeY = cut ? yoke : Pb.y + 0.5;
    const [armTop, armLow] = cut ? splitAt(bArm, polyLen(bArm.slice(0, cut.i)) + dist(bArm[cut.i - 1], P(cut.x, yoke))) : [bArm, bArm];
    const yk = piece('yoke', 'Back yoke', 'Cut 2 on fold (outer + lining)');
    const Yc = armTop[armTop.length - 1];
    edge(yk, bNeck, 'seam'); edge(yk, line(G, Pb), 'seam'); edge(yk, armTop, 'seam'); edge(yk, line(Yc, P(0, yokeY)), 'seam'); edge(yk, line(P(0, yokeY), O), 'fold');
    yk.grain = { a: P(Lx * 0.3, yokeY - 2.2), b: P(Lx * 0.3 + 10, yokeY - 2.2) };
    yk.labels = { at: P(Lx * 0.55, 3.2), small: true };

    const bk = piece('shirt-back', 'Shirt back', 'Cut 1 on fold');
    const hemB = bezier(sideB[2], P(sideB[2].x - 4, Lsh), P(backW * 0.45, Lsh), P(-pleat, Lsh), 20);
    edge(bk, line(P(-pleat, yokeY), Yc), 'seam'); edge(bk, armLow, 'seam');
    edge(bk, spline(sideB, null, null, 10), 'seam'); edge(bk, hemB, 'narrowhem'); edge(bk, line(P(-pleat, Lsh), P(-pleat, yokeY)), 'fold');
    if (pleat) { bk.lines.push({ pts: [P(0, yokeY), P(0, yokeY + 8)], dash: 'dash', label: 'Box pleat' }); bk.notes.push('Fold a 4 cm box pleat at centre back under the yoke'); }
    bk.grain = { a: P(backW * 0.75, yS + 2), b: P(backW * 0.75, Lsh - 14) };
    const backAH = polyLen(bArm);
    notch(bk, armLow, polyLen(armLow) * 0.5, 2);
    bk.labels = { at: P(backW * 0.38, yS + 6) };

    // front: CF at x = 0, side to the right
    const ext = 1.75, facing = 4;
    const Fn = P(Gx, 0), slF = SLb - 0.5;
    const Fp = P(Gx + Math.sqrt(Math.max(1, slF * slF - 25)), 5);
    const Tx = frontW - 2.5, Zf = P(frontW, yS);
    const fArm = spline([Fp, P(Tx, yS - (yS - Fp.y) * 0.4), P(Tx + 1.4, yS - 1.4), Zf], null, add(Zf, P(3, 0.1)));
    const fNeck = bezier(Fn, P(Gx - 0.2, ND * 0.55), P(Gx * 0.45, ND), P(0, ND), 18);
    const sideF = spline([Zf, P(frontW - waistIn, yW), P(frontW - waistIn * 0.4, Lsh - tail)], null, null, 10);
    const hemF = bezier(sideF[sideF.length - 1], P(frontW - waistIn * 0.4 - 4, Lsh), P(frontW * 0.45, Lsh), P(0, Lsh), 20);
    const fr = piece('shirt-front', 'Shirt front', 'Cut 2 (a pair)');
    const xF = -(ext + facing);
    edge(fr, line(P(xF, ND), P(0, ND)), 'seam');
    edge(fr, rev(fNeck), 'seam');
    edge(fr, line(Fn, Fp), 'seam');
    edge(fr, fArm, 'seam');
    edge(fr, sideF, 'seam');
    edge(fr, hemF, 'narrowhem');
    edge(fr, line(P(0, Lsh), P(xF, Lsh)), 'narrowhem');
    edge(fr, line(P(xF, Lsh), P(xF, ND)), 'seam');
    fr.lines.push({ pts: [P(0, ND), P(0, Lsh)], dash: 'dashdot', label: 'Centre front' });
    fr.lines.push({ pts: [P(-ext, ND), P(-ext, Lsh)], dash: 'dash', label: 'Fold' });
    const frontAH = polyLen(fArm);
    notch(fr, fArm, frontAH * 0.65, 1);
    // buttons on CF
    const first = ND + 6.5, last = Lsh - 18, nB = Math.max(4, Math.round((last - first) / 9.5) + 1);
    fr.marks = [];
    for (let i = 0; i < nB; i++) fr.marks.push({ p: P(0, first + (last - first) * i / (nB - 1)), button: true });
    fr.grain = { a: P(frontW * 0.8, yS + 2), b: P(frontW * 0.8, Lsh - 14) };
    fr.labels = { at: P(frontW * 0.45, yS + 13) };
    // pocket placement on the left front
    const pkX = Gx + 1, pkY = yS - 6;
    if (o.pocket) fr.lines.push({ pts: [P(pkX, pkY), P(pkX + 12, pkY), P(pkX + 12, pkY + 13.5), P(pkX + 6, pkY + 15), P(pkX, pkY + 13.5), P(pkX, pkY)], dash: 'dot', label: 'Pocket (left front)' });
    fr.notes.push('Right front: buttonholes on CF. Left front: buttons on CF.');

    // sleeve
    const avgDepth = ((Zb.y - Pb.y) + (Zf.y - Fp.y)) / 2;
    const cuffDepth = 6, cuffLen = m.wrist + 8;
    const sl = draftSleeve({
      name: 'Shirt sleeve', backAH, frontAH, ease: 1.5, capHeight: avgDepth * 0.55, minBicep: m.chest * 0.38 + 2,
      length: m.sleeveLength - cuffDepth + 1.5, hemHalf: (cuffLen - 2 + 5) / 2, cuff: true, placket: 13,
      backNotchFromShoulder: backAH - polyLen(armLow) * 0.5, frontNotch: frontAH * 0.35
    });

    // neckline length for collar
    const neckHalf = polyLen(bNeck) + polyLen(fNeck);
    const Lh = neckHalf;
    const band = piece('collar-band', 'Collar band', 'Cut 2 (+ interfacing)');
    const bLow = [P(0, 3.5), P(Lh * 0.5, 3.5), ...bezier(P(Lh * 0.5, 3.5), P(Lh * 0.75, 3.5), P(Lh * 0.92, 3.1), P(Lh, 2.3), 12).slice(1)];
    const bTop = [P(0, 0), P(Lh * 0.5, 0), ...bezier(P(Lh * 0.5, 0), P(Lh * 0.75, 0), P(Lh * 0.92, -0.4), P(Lh, -1.1), 12).slice(1)];
    const tip = bezier(P(Lh, 2.3), P(Lh + ext * 0.8, 2.15), P(Lh + ext + 0.2, 1.2), P(Lh + ext - 0.4, -0.6), 10);
    edge(band, line(P(0, 0), P(0, 3.5)), 'fold');
    edge(band, bLow, 'seam');
    edge(band, tip, 'seam');
    edge(band, [P(Lh + ext - 0.4, -0.6), P(Lh, -1.1)], 'seam');
    edge(band, rev(bTop), 'seam');
    band.notches.push({ p: at(bLow, polyLen(bNeck)).p, count: 1 }, { p: at(bLow, Lh).p, count: 1 });
    band.grain = { a: P(1.5, 1.75), b: P(Math.min(Lh * 0.6, 14), 1.75) };
    band.labels = { at: P(Lh * 0.5, 1.6), small: true };
    const col = piece('collar', 'Collar', 'Cut 2 (+ interfacing) on fold');
    const cLow = [P(0, 0), P(Lh * 0.55, 0), ...bezier(P(Lh * 0.55, 0), P(Lh * 0.8, 0), P(Lh * 0.93, -0.4), P(Lh, -1.1), 10).slice(1)];
    const cpt = P(Lh + 1.5, -1.1 - 6.2);
    const cUp = [P(0, -4.5), P(Lh * 0.5, -4.5), ...bezier(P(Lh * 0.5, -4.5), P(Lh * 0.8, -4.6), P(Lh + 0.6, -5.6), cpt, 12).slice(1)];
    edge(col, line(P(0, -4.5), P(0, 0)), 'fold');
    edge(col, cLow, 'seam');
    edge(col, line(P(Lh, -1.1), cpt), 'seam');
    edge(col, rev(cUp), 'seam');
    col.notches.push({ p: at(cLow, polyLen(bNeck)).p, count: 1 });
    col.grain = { a: P(2, -2.2), b: P(Math.min(Lh * 0.6, 14), -2.2) };
    col.labels = { at: P(Lh * 0.55, -2.4), small: true };
    const cuff = piece('cuff', 'Cuff', 'Cut 2 (+ interfacing)');
    edge(cuff, line(P(0, 0), P(cuffLen, 0))); edge(cuff, line(P(cuffLen, 0), P(cuffLen, 2 * cuffDepth))); edge(cuff, line(P(cuffLen, 2 * cuffDepth), P(0, 2 * cuffDepth))); edge(cuff, line(P(0, 2 * cuffDepth), P(0, 0)));
    cuff.lines.push({ pts: [P(0, cuffDepth), P(cuffLen, cuffDepth)], dash: 'dash', label: 'Fold' });
    cuff.marks = [{ p: P(1.2, cuffDepth * 1.5), button: true }];
    cuff.grain = { a: P(cuffLen * 0.25, cuffDepth * 0.5), b: P(cuffLen * 0.75, cuffDepth * 0.5) };
    cuff.labels = { at: P(cuffLen * 0.5, cuffDepth * 1.5), small: true };
    const pieces = [fr, bk, yk, sl.piece, band, col, cuff];
    if (o.pocket) {
      const pk = piece('pocket', 'Chest pocket', 'Cut 1');
      const top = 3;
      edge(pk, line(P(0, -top), P(12, -top)), 'hem'); edge(pk, line(P(12, -top), P(12, 13.5))); edge(pk, line(P(12, 13.5), P(6, 15))); edge(pk, line(P(6, 15), P(0, 13.5))); edge(pk, line(P(0, 13.5), P(0, -top)));
      pk.lines.push({ pts: [P(0, 0), P(12, 0)], dash: 'dash', label: 'Fold' });
      pk.grain = { a: P(6, 2), b: P(6, 11) };
      pk.labels = { at: P(6, 6.5), small: true };
      pieces.push(pk);
    }
    return {
      pieces,
      checks: {
        'Back shoulder / front shoulder': [SLb, dist(Fn, Fp)],
        'Armhole (back + front)': [backAH + frontAH],
        'Sleeve crown / armhole': [sl.capLen, backAH + frontAH],
        'Side seam back / front': [polyLen(spline(sideB, null, null, 10)), polyLen(sideF)]
      },
      finished: { Chest: m.chest + E, 'Shirt length (CB)': Lsh, 'Sleeve + cuff': sl.length - 1.5 + cuffDepth, Bicep: sl.bicep, Cuff: cuffLen - 2, 'Collar (neck)': 2 * Lh },
      sleeve: sl
    };
  }

  /* ---------- garments ---------- */
  const SLEEVE_FRACTION = { short: 0.38, elbow: 0.55, threequarter: 0.78, long: 1 };
  function womenSleeve(b, m, o) {
    if (!o.sleeve || o.sleeve === 'none') return null;
    const avgDepth = (b.backDepth + b.frontDepth) / 2;
    const length = m.sleeveLength * SLEEVE_FRACTION[o.sleeve];
    const base = { backAH: b.backAH, frontAH: b.frontAH, ease: 3, capHeight: avgDepth * 0.8, minBicep: m.upperArm + 5, backNotchFromShoulder: b.backNotch, frontNotch: b.frontNotch, length };
    const first = draftSleeve(Object.assign({}, base, { hemHalf: 999 }));
    const w = first.bicep / 2, h = first.capHeight;
    const wristHalf = (m.wrist + 12) / 2; // a closed sleeve must pass over the hand
    const t = clamp((length - h) / Math.max(1, m.sleeveLength - h), 0, 1);
    const hemHalf = o.sleeve === 'short' ? w - 1 : w - (w - wristHalf) * t;
    return draftSleeve(Object.assign({}, base, { hemHalf: Math.max(hemHalf, Math.min(w, wristHalf)) }));
  }

  function garment(kind, m, o) {
    const warnings = [];
    let pieces = [], finished = {}, checks = {}, method = [];
    if (kind === 'skirt') {
      const T = m.waist / 2 + o.waistEase / 2, fit = { backT: T * 0.485, frontT: T * 0.515 };
      const s = draftSkirt(m, { length: o.length, hipEase: o.hipEase, style: o.style }, fit);
      pieces = [s.front, s.back, s.waistband];
      finished = { Waist: s.waistBack * 2 + s.waistFront * 2, Hip: s.hipFinished, Hem: s.hem, Length: o.length };
      checks = { 'Side seam back / front': [s.sideBack, s.sideFront] };
      method = ['Straight skirt block after W. Aldrich, Metric Pattern Cutting for Women\'s Wear (hip ease 1.5 cm on the back, 1.25 cm waist rise at the side, darts at thirds).'];
    } else if (kind === 'dress' || kind === 'top') {
      const b = draftBodice(m, { bustEase: o.bustEase, waistEase: o.waistEase, neckline: o.neckline, backFold: false, bodiceHem: kind === 'top' && !o.peplum });
      pieces = [b.front, b.back];
      checks = {
        'Shoulder back / front': [b.shoulderBack, b.shoulderFront],
        'Side seam back / front': [b.sideBack, b.sideFront]
      };
      const sl = womenSleeve(b, m, o);
      if (sl) { pieces.push(sl.piece); checks['Sleeve crown / armhole'] = [sl.capLen, b.backAH + b.frontAH]; }
      finished = { Bust: b.finishedBust, Waist: 2 * (b.waistBack + b.waistFront) };
      method = ['Bodice block after W. Aldrich\'s close-fitting bodice block, with the shoulder bust dart rotated into a side dart (pivot at bust point).'];
      if (sl) method.push('One-piece set-in sleeve: crown height 0.8 × average armhole depth, width solved so the crown is ' + sl.ease.toFixed(1) + ' cm longer than the armhole (ease).');
      if (kind === 'dress') {
        const s = draftSkirt(m, { length: o.length, hipEase: o.hipEase, style: o.style, dress: true, singleBackDart: true, backDartX: b.backDartX, frontDartFromCF: b.frontDartFromCF }, { backT: b.waistBack, frontT: b.waistFront });
        pieces.push(s.front, s.back);
        finished.Hip = s.hipFinished; finished.Hem = s.hem; finished['Skirt length'] = o.length;
        checks['Waist seam bodice / skirt'] = [2 * (b.waistBack + b.waistFront), 2 * (s.waistBack + s.waistFront)];
        checks['Skirt side seam back / front'] = [s.sideBack, s.sideFront];
        method.push('Skirt after Aldrich\'s straight skirt block, waist matched to the bodice waist and darts lined up with the bodice darts.');
      } else if (o.peplum) {
        const pp = draftPeplum(b.waistBack, b.waistFront, o.peplumDepth, o.peplumFullness);
        pieces.push(pp.front, pp.back);
        finished['Peplum depth'] = o.peplumDepth;
        method.push('Circular peplum: inner radius = waist ÷ ' + (o.peplumFullness === 'half' ? 'π (half circle)' : '2π (full circle)') + '.');
      }
      if (sl) { finished.Bicep = sl.bicep; finished['Sleeve length'] = sl.length; }
      finished['Nape to waist'] = m.napeToWaist;
    } else if (kind === 'shirt') {
      const s = draftShirt(m, o);
      pieces = s.pieces; finished = s.finished; checks = s.checks;
      method = ['Shirt block after W. Aldrich, Metric Pattern Cutting for Menswear (classic shirt), simplified: straight yoke line, grown-on front facing, two-piece collar.', 'Shirt sleeve: flatter crown (0.55 × armhole depth), crown ' + s.sleeve.ease.toFixed(1) + ' cm longer than the armhole.'];
    }
    // generic sanity checks
    Object.entries(checks).forEach(([k, v]) => { if (v.length === 2 && Math.abs(v[0] - v[1]) > (k.startsWith('Sleeve') ? 6 : 1.2)) warnings.push(k + ' differ by ' + Math.abs(v[0] - v[1]).toFixed(1) + ' cm'); });
    return { pieces, finished, checks, warnings, method };
  }

  /* ---------- rendering primitives (cm) ---------- */
  function bbox(pts) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; pts.forEach((p) => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }); return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }

  function primitives(pc, opt) {
    const sa = opt.sa ? opt.saWidth : 0, hem = opt.sa ? opt.hemWidth : 0;
    const net = outline(pc), prims = [];
    const cutLine = sa > 0 ? offsetOutline(pc, sa, hem) : net;
    prims.push({ t: 'poly', pts: cutLine, closed: true, w: 0.05, role: 'cut' });
    if (sa > 0) prims.push({ t: 'poly', pts: net, closed: true, w: 0.025, dash: 'dash', role: 'stitch' });
    // fold edges get a marker
    pc.edges.filter((e) => e.kind === 'fold').forEach((e) => {
      const a = e.pts[0], b = e.pts[e.pts.length - 1], v = unit(sub(b, a));
      const cen = bbox(net), mid = lerp(a, b, 0.5);
      let n = P(-v.y, v.x); if ((cen.x0 + cen.w / 2 - mid.x) * n.x + (cen.y0 + cen.h / 2 - mid.y) * n.y < 0) n = mul(n, -1);
      const L = dist(a, b), s0 = L * 0.25, s1 = L * 0.75;
      const q0 = add(add(a, mul(v, s0)), mul(n, 1.5)), q1 = add(add(a, mul(v, s1)), mul(n, 1.5));
      prims.push({ t: 'poly', pts: [add(a, mul(v, s0)), q0, q1, add(a, mul(v, s1))], w: 0.03, role: 'mark' });
      [s0, s1].forEach((s) => { const tipP = add(a, mul(v, s)); prims.push({ t: 'poly', pts: [add(tipP, add(mul(n, 0.6), mul(v, 0.35))), tipP, add(tipP, add(mul(n, 0.6), mul(v, -0.35)))], w: 0.03, role: 'mark' }); });
      const ang = Math.atan2(v.y, v.x) * 180 / Math.PI;
      const tp = add(lerp(q0, q1, 0.5), mul(n, 0.9));
      prims.push({ t: 'text', p: tp, text: 'Place on fold', size: 0.45, rot: Math.abs(ang) > 90 ? ang + 180 : ang, anchor: 'middle', role: 'mark' });
    });
    // darts
    pc.darts.forEach((d) => { prims.push({ t: 'poly', pts: [d.a, d.apex, d.b], w: 0.03, role: 'dart' }); prims.push({ t: 'dot', p: d.apex, r: 0.15, role: 'dart' }); });
    pc.lines.forEach((l) => {
      prims.push({ t: 'poly', pts: l.pts, w: 0.025, dash: l.dash === 'solid' ? null : l.dash, role: 'mark' });
      if (l.label) { const a = l.pts[0], b = l.pts[l.pts.length - 1]; const v = unit(sub(b, a)); const ang = Math.atan2(v.y, v.x) * 180 / Math.PI; const m2 = lerp(a, b, 0.5); prims.push({ t: 'text', p: add(m2, P(0, -0.25)), text: l.label, size: 0.38, rot: Math.abs(ang) > 90 ? ang + 180 : ang, anchor: 'middle', role: 'mark' }); }
    });
    (pc.marks || []).forEach((mk) => { if (mk.button) { prims.push({ t: 'circle', p: mk.p, r: 0.6, w: 0.025, role: 'mark' }); prims.push({ t: 'poly', pts: [add(mk.p, P(-0.9, 0)), add(mk.p, P(0.9, 0))], w: 0.025, role: 'mark' }); } else { prims.push({ t: 'poly', pts: [add(mk.p, P(-0.6, 0)), add(mk.p, P(0.6, 0))], w: 0.025, role: 'mark' }); prims.push({ t: 'poly', pts: [add(mk.p, P(0, -0.6)), add(mk.p, P(0, 0.6))], w: 0.025, role: 'mark' }); if (mk.label) prims.push({ t: 'text', p: add(mk.p, P(0.8, -0.3)), text: mk.label, size: 0.4, role: 'mark' }); } });
    // notches: tick across the allowance on the nearest outline segment
    const sgn = signedArea(net) > 0 ? 1 : -1;
    pc.notches.forEach((nt) => {
      let best = null, bd = Infinity;
      for (let i = 0; i < net.length; i++) { const a = net[i], b = net[(i + 1) % net.length]; const ab = sub(b, a); const t = clamp(((nt.p.x - a.x) * ab.x + (nt.p.y - a.y) * ab.y) / ((ab.x * ab.x + ab.y * ab.y) || 1), 0, 1); const q = add(a, mul(ab, t)); const d = dist(q, nt.p); if (d < bd) { bd = d; best = { q, d: unit(ab) }; } }
      if (!best) return;
      const n = sgn > 0 ? P(best.d.y, -best.d.x) : P(-best.d.y, best.d.x);
      const ln = Math.max(sa, 0.4) + 0.15;
      const offs = nt.count === 2 ? [-0.35, 0.35] : [0];
      offs.forEach((o) => { const base = add(best.q, mul(best.d, o)); prims.push({ t: 'poly', pts: [add(base, mul(n, -0.5)), add(base, mul(n, ln))], w: 0.04, role: 'notch' }); });
    });
    if (pc.grain) {
      const a = pc.grain.a, b = pc.grain.b, v = unit(sub(b, a)), n = P(-v.y, v.x);
      prims.push({ t: 'poly', pts: [a, b], w: 0.03, role: 'grain' });
      [[a, v], [b, mul(v, -1)]].forEach(([p, dv]) => prims.push({ t: 'poly', pts: [add(p, add(mul(dv, 0.9), mul(n, 0.45))), p, add(p, add(mul(dv, 0.9), mul(n, -0.45)))], w: 0.03, role: 'grain' }));
      const ang = Math.atan2(v.y, v.x) * 180 / Math.PI;
      prims.push({ t: 'text', p: add(lerp(a, b, 0.5), mul(n, -0.35)), text: 'Grain', size: 0.38, rot: Math.abs(ang) > 90 ? ang + 180 : ang, anchor: 'middle', role: 'grain' });
    }
    // label block
    const lab = pc.labels && pc.labels.at ? pc.labels.at : (() => { const b = bbox(net); return P(b.x0 + b.w / 2, b.y0 + b.h / 2); })();
    const small = pc.labels && pc.labels.small;
    const lines = [pc.name, pc.cut].concat(small ? [] : (opt.title ? [opt.title] : [])).concat(small ? [] : pc.notes);
    lines.forEach((t, i) => prims.push({ t: 'text', p: P(lab.x, lab.y + (small ? i * 0.6 : i * 0.75)), text: t, size: i === 0 ? (small ? 0.5 : 0.75) : (small ? 0.36 : 0.42), bold: i === 0, anchor: 'middle', role: 'label' }));
    return { prims, box: bbox(cutLine.concat(net)) };
  }

  // shelf-pack pieces (each drawn once) into a sheet of given width
  function layout(pieces, opt, width, gap) {
    gap = gap == null ? 3 : gap;
    const items = pieces.map((pc) => ({ pc, ...primitives(pc, opt) }));
    const order = items.slice().sort((a, b) => b.box.h - a.box.h);
    let x = gap, y = gap, rowH = 0, W = 0;
    order.forEach((it) => {
      if (x + it.box.w + gap > width && x > gap) { x = gap; y += rowH + gap; rowH = 0; }
      it.dx = x - it.box.x0; it.dy = y - it.box.y0;
      x += it.box.w + gap; rowH = Math.max(rowH, it.box.h); W = Math.max(W, x);
    });
    return { items, w: Math.max(W, 20), h: y + rowH + gap };
  }

  // rough fabric estimate: folded fabric, grain parallel to selvedge
  function fabricEstimate(pieces, opt, fabricWidth) {
    const usable = fabricWidth / 2 - 1;
    const boxes = [];
    pieces.forEach((pc) => {
      const b = primitives(pc, opt).box;
      const cut = pc.cut.toLowerCase();
      const times = /cut 4/.test(cut) ? 2 : 1;
      for (let i = 0; i < times; i++) boxes.push({ w: b.w, h: b.h, name: pc.name });
    });
    const tooWide = boxes.filter((b) => b.w > usable).map((b) => b.name);
    boxes.sort((a, b) => b.h - a.h);
    let x = 0, y = 0, rowH = 0;
    boxes.forEach((b) => { const w = Math.min(b.w, usable); if (x + w > usable && x > 0) { x = 0; y += rowH + 1; rowH = 0; } x += w + 1; rowH = Math.max(rowH, b.h); });
    return { length: (y + rowH) * 1.1 + 10, tooWide };
  }

  function svgString(lay, opt) {
    const W = lay.w, H = lay.h;
    const col = opt.colors || { cut: '#111', stitch: '#111', mark: '#333', dart: '#d1342f', notch: '#d1342f', grain: '#1f4fd6', label: '#111' };
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const f = (n) => (Math.round(n * 1000) / 1000).toString();
    let s = '';
    lay.items.forEach((it) => {
      s += '<g transform="translate(' + f(it.dx) + ' ' + f(it.dy) + ')">';
      it.prims.forEach((p) => {
        const c = col[p.role] || '#111';
        if (p.t === 'poly') s += '<' + (p.closed ? 'polygon' : 'polyline') + ' points="' + p.pts.map((q) => f(q.x) + ',' + f(q.y)).join(' ') + '" fill="' + (p.role === 'cut' && opt.fill ? opt.fill : 'none') + '" stroke="' + c + '" stroke-width="' + f(p.w) + '"' + (p.dash ? ' stroke-dasharray="' + (p.dash === 'dot' ? '0.12 0.25' : p.dash === 'dashdot' ? '1 0.3 0.15 0.3' : '0.5 0.3') + '"' : '') + ' stroke-linejoin="round" stroke-linecap="round"/>';
        else if (p.t === 'dot') s += '<circle cx="' + f(p.p.x) + '" cy="' + f(p.p.y) + '" r="' + f(p.r) + '" fill="' + c + '"/>';
        else if (p.t === 'circle') s += '<circle cx="' + f(p.p.x) + '" cy="' + f(p.p.y) + '" r="' + f(p.r) + '" fill="none" stroke="' + c + '" stroke-width="' + f(p.w) + '"/>';
        else if (p.t === 'text') s += '<text x="' + f(p.p.x) + '" y="' + f(p.p.y) + '" font-size="' + f(p.size) + '" font-family="Inter, Arial, sans-serif"' + (p.bold ? ' font-weight="700"' : '') + ' text-anchor="' + (p.anchor || 'start') + '" fill="' + c + '"' + (p.rot ? ' transform="rotate(' + f(p.rot) + ' ' + f(p.p.x) + ' ' + f(p.p.y) + ')"' : '') + '>' + esc(p.text) + '</text>';
      });
      s += '</g>';
    });
    // 5 cm test square
    if (opt.testSquare !== false) {
      s += '<g><rect x="' + f(W - 8) + '" y="1" width="5" height="5" fill="none" stroke="' + (col.cut) + '" stroke-width="0.04"/><text x="' + f(W - 5.5) + '" y="3.7" font-size="0.6" text-anchor="middle" font-family="Inter, Arial, sans-serif" fill="' + col.label + '">5 cm</text></g>';
    }
    return { body: s, w: W, h: H };
  }

  const api = { P, dist, polyLen, outline, offsetOutline, draftBodice, draftSkirt, draftSleeve, draftShirt, draftPeplum, garment, primitives, layout, svgString, fabricEstimate, bbox };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Cutline = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
