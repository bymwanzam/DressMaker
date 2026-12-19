/* Cutline UI: measurement form, design sketch, pattern view and downloads. */
{
  const C = window.Cutline;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- data ---------- */
  const WM = {
    bust: ['Bust', 'Fullest part of the bust, tape level'],
    waist: ['Waist', 'Natural waist, the narrowest part'],
    hip: ['Hip', 'Fullest part of the hips'],
    napeToWaist: ['Nape to waist', 'Back: neck bone down to the waist'],
    waistToHip: ['Waist to hip', 'Side: waist down to the fullest hip'],
    armDepth: ['Armhole depth', 'Back: neck bone down to underarm level'],
    backWidth: ['Back width', 'Across the back between the arm creases'],
    chest: ['Chest width', 'Across the front between the arm creases, above the bust'],
    shoulder: ['Shoulder length', 'Neck base to shoulder tip, one side'],
    neck: ['Neck', 'Round the base of the neck'],
    upperArm: ['Round sleeve', 'Fullest part of the upper arm'],
    wrist: ['Wrist', 'Round the wrist bone'],
    sleeveLength: ['Sleeve length', 'Shoulder tip over the bent elbow to the wrist'],
    waistToKnee: ['Waist to knee', 'Side: waist down to the middle of the knee'],
    knee: ['Knee round, both legs', 'Round both knees together, feet together'],
    waistToFloor: ['Waist to floor', 'Side: waist down to the floor, in the shoes she will wear'],
    offShoulder: ['Off-shoulder round', 'Round the body and both upper arms, where the neckline sits'],
    bodyRise: ['Body rise', 'Sitting on a flat chair: side waist down to the seat'],
    thigh: ['Thigh', 'Fullest part of one thigh']
  };
  const MM = {
    chest: ['Chest', 'Fullest part of the chest, under the arms'],
    waist: ['Waist', 'Where the trousers sit, used for slim fit'],
    neck: ['Neck', 'Round the neck where the collar sits'],
    napeToWaist: ['Nape to waist', 'Back: neck bone down to the waist'],
    scyeDepth: ['Armhole depth', 'Back: neck bone down to underarm level'],
    halfBack: ['Half back', 'Centre back to the back arm crease'],
    shirtLength: ['Shirt length', 'Back: neck bone down to the hem'],
    sleeveLength: ['Sleeve length', 'Shoulder tip to the wrist bone'],
    wrist: ['Wrist', 'Round the wrist bone']
  };
  const USES = {
    dress: ['bust', 'waist', 'hip', 'napeToWaist', 'waistToHip', 'armDepth', 'backWidth', 'chest', 'shoulder', 'neck', 'upperArm', 'wrist', 'sleeveLength'],
    top: ['bust', 'waist', 'napeToWaist', 'armDepth', 'backWidth', 'chest', 'shoulder', 'neck', 'upperArm', 'wrist', 'sleeveLength'],
    skirt: ['waist', 'hip', 'waistToHip'],
    shirt: ['chest', 'waist', 'neck', 'napeToWaist', 'scyeDepth', 'halfBack', 'shirtLength', 'sleeveLength', 'wrist'],
    mermaid: ['bust', 'waist', 'hip', 'napeToWaist', 'waistToHip', 'waistToKnee', 'knee', 'waistToFloor', 'armDepth', 'backWidth', 'chest', 'shoulder', 'neck', 'upperArm', 'wrist', 'sleeveLength'],
    offshoulder: ['bust', 'waist', 'offShoulder', 'napeToWaist', 'waistToFloor', 'armDepth', 'backWidth', 'chest', 'shoulder', 'neck', 'upperArm', 'sleeveLength'],
    wshirt: ['bust', 'waist', 'hip', 'napeToWaist', 'waistToHip', 'armDepth', 'backWidth', 'chest', 'shoulder', 'neck', 'upperArm', 'sleeveLength'],
    trousers: ['waist', 'hip', 'waistToHip', 'bodyRise', 'thigh', 'waistToFloor']
  };
  const W_SIZES = [8, 10, 12, 14, 16, 18, 20];
  const W_TABLE = {
    bust: [80, 84, 88, 92, 97, 102, 107], waist: [60, 64, 68, 72, 77, 82, 87], hip: [86, 90, 94, 98, 103, 108, 113],
    napeToWaist: [40.2, 40.6, 41, 41.4, 41.8, 42.2, 42.6], waistToHip: [20.2, 20.4, 20.6, 20.8, 21, 21.2, 21.4],
    armDepth: [20, 20.5, 21, 21.5, 22.2, 22.9, 23.6], backWidth: [32, 33.2, 34.4, 35.6, 37, 38.4, 39.8],
    chest: [30, 31.2, 32.4, 33.6, 35, 36.4, 37.8], shoulder: [11.75, 12, 12.25, 12.5, 12.8, 13.1, 13.4],
    neck: [35, 36, 37, 38, 39.2, 40.4, 41.6], upperArm: [25, 26.8, 28.6, 30.4, 32.6, 34.8, 37],
    wrist: [15, 15.5, 16, 16.5, 17, 17.5, 18], sleeveLength: [57.5, 58, 58.5, 59, 59.5, 60, 60.5],
    waistToKnee: [57, 57.5, 58, 58.5, 59, 59.5, 60], knee: [68, 71, 74, 78, 83, 88, 92],
    waistToFloor: [103, 103.5, 104, 104.5, 105, 105.5, 106], offShoulder: [93, 97, 102, 107, 113, 120, 128],
    bodyRise: [27, 27.5, 28, 28.5, 29.2, 29.9, 30.6], thigh: [51, 53.5, 56, 58.5, 61.5, 64.5, 67.5]
  };
  const M_SIZES = [88, 92, 96, 100, 104, 108, 112];
  const M_TABLE = {
    chest: M_SIZES, waist: [74, 78, 82, 86, 90, 96, 102], neck: [37, 38, 39, 40, 41, 42, 43],
    napeToWaist: [43.4, 43.8, 44.2, 44.6, 45, 45.4, 45.8], scyeDepth: [21.8, 22.2, 22.6, 23, 23.4, 23.8, 24.2],
    halfBack: [18.5, 19, 19.5, 20, 20.5, 21, 21.5], shirtLength: [78, 78.5, 79, 79.5, 80, 80.5, 81],
    sleeveLength: [62, 63, 63.5, 64, 64.5, 65, 65.5], wrist: [16.5, 17, 17, 17.5, 18, 18.5, 19]
  };
  const sizeOf = (table, i) => Object.fromEntries(Object.entries(table).map(([k, v]) => [k, v[i]]));

  const STYLE = {
    dress: [
      ['neckline', 'Neckline', [['round', 'Round'], ['scoop', 'Scoop'], ['v', 'V-neck'], ['boat', 'Boat']]],
      ['sleeve', 'Sleeve', [['none', 'Sleeveless'], ['short', 'Short'], ['elbow', 'Elbow'], ['threequarter', 'Three-quarter'], ['long', 'Long']]],
      ['style', 'Skirt shape', [['straight', 'Straight'], ['pencil', 'Pencil'], ['aline', 'A-line']]],
      ['fit', 'Fit', [['close', 'Close'], ['regular', 'Regular'], ['relaxed', 'Relaxed']]],
      ['length', 'Skirt length (waist to hem)', 'len']
    ],
    skirt: [
      ['style', 'Shape', [['straight', 'Straight'], ['pencil', 'Pencil'], ['aline', 'A-line']]],
      ['fit', 'Fit at the hip', [['close', 'Close'], ['regular', 'Regular'], ['relaxed', 'Relaxed']]],
      ['length', 'Length (waist to hem)', 'len']
    ],
    top: [
      ['neckline', 'Neckline', [['round', 'Round'], ['scoop', 'Scoop'], ['v', 'V-neck'], ['boat', 'Boat']]],
      ['sleeve', 'Sleeve', [['none', 'Sleeveless'], ['short', 'Short'], ['elbow', 'Elbow'], ['threequarter', 'Three-quarter'], ['long', 'Long']]],
      ['peplum', 'Peplum', [['full', 'Full circle'], ['half', 'Half circle'], ['none', 'None, waist length']]],
      ['fit', 'Fit', [['close', 'Close'], ['regular', 'Regular'], ['relaxed', 'Relaxed']]],
      ['peplumDepth', 'Peplum depth', 'len']
    ],
    shirt: [
      ['fit', 'Fit', [['slim', 'Slim'], ['regular', 'Regular'], ['relaxed', 'Relaxed']]],
      ['pleat', 'Back pleat', [['yes', 'Box pleat'], ['no', 'Plain back']]],
      ['pocket', 'Chest pocket', [['yes', 'Yes'], ['no', 'No']]]
    ],
    mermaid: [
      ['neckline', 'Lace yoke neckline', [['round', 'Round, high'], ['boat', 'Boat']]],
      ['sleeve', 'Sleeve', [['none', 'Sleeveless'], ['short', 'Short'], ['elbow', 'Elbow'], ['threequarter', 'Three-quarter'], ['long', 'Long']]],
      ['flare', 'Flare at the hem', [['slight', 'Slight'], ['full', 'Full'], ['none', 'None, straight']]],
      ['drape', 'Hip drape', [['left', 'Left hip'], ['right', 'Right hip'], ['none', 'None']]],
      ['headwrap', 'Matching headwrap', [['yes', 'Yes'], ['no', 'No']]],
      ['fit', 'Fit', [['close', 'Close'], ['regular', 'Regular'], ['relaxed', 'Relaxed']]],
      ['flareFrom', 'Flare starts below the knee', 'len']
    ],
    offshoulder: [
      ['skirt', 'Skirt', [['gathered', 'Gathered'], ['pleated', 'Pleated']]],
      ['fullness', 'Skirt fullness', [['2', '2 × waist'], ['2.5', '2.5 × waist'], ['3', '3 × waist']]],
      ['sleeveLen', 'Puff sleeve', [['short', 'Short'], ['elbow', 'To the elbow']]],
      ['puff', 'Puff size', [['0.5', 'Small'], ['0.7', 'Medium'], ['1', 'Large']]],
      ['border', 'Contrast hem border', [['yes', 'Yes'], ['no', 'No']]],
      ['fit', 'Fit', [['close', 'Close'], ['regular', 'Regular'], ['relaxed', 'Relaxed']]],
      ['offDepth', 'Neckline above the underarm', 'len'],
      ['borderH', 'Border depth', 'len']
    ],
    wshirt: [
      ['sleeve', 'Sleeve', [['elbow', 'Elbow, turned-up cuff'], ['short', 'Short, turned-up cuff']]],
      ['pockets', 'Flap chest pockets', [['yes', 'Yes'], ['no', 'No']]],
      ['fit', 'Fit', [['close', 'Close'], ['regular', 'Regular'], ['relaxed', 'Relaxed']]],
      ['lengthBelow', 'Length below the waist (at CF)', 'len']
    ],
    trousers: [
      ['closure', 'Zip', [['back', 'Centre back'], ['side', 'Left side']]],
      ['fit', 'Fit at the hip', [['close', 'Close'], ['regular', 'Regular'], ['relaxed', 'Relaxed']]],
      ['legHem', 'Width round each leg at the hem', 'len'],
      ['hemAbove', 'Hem above the floor', 'len']
    ]
  };
  const DEFAULT_STYLE = {
    dress: { neckline: 'round', sleeve: 'short', style: 'straight', fit: 'regular', length: 60 },
    skirt: { style: 'aline', fit: 'regular', length: 65 },
    top: { neckline: 'round', sleeve: 'short', peplum: 'full', fit: 'regular', peplumDepth: 18 },
    shirt: { fit: 'regular', pleat: 'yes', pocket: 'yes' },
    mermaid: { neckline: 'round', sleeve: 'none', flare: 'slight', drape: 'left', headwrap: 'yes', fit: 'regular', flareFrom: 12 },
    offshoulder: { skirt: 'gathered', fullness: '2.5', sleeveLen: 'elbow', puff: '0.7', border: 'yes', fit: 'regular', offDepth: 6, borderH: 18 },
    wshirt: { sleeve: 'elbow', pockets: 'yes', fit: 'regular', lengthBelow: 18 },
    trousers: { closure: 'back', fit: 'regular', legHem: 80, hemAbove: 1 }
  };
  const NAMES = { dress: 'Dress', skirt: 'Skirt', top: 'Kaba-style top', shirt: "Men's shirt", mermaid: 'Mermaid dress', offshoulder: 'Off-shoulder maxi dress', wshirt: "Women's fitted shirt", trousers: 'Wide-leg trousers' };
  const SHORT = { dress: 'Dress', skirt: 'Skirt', top: 'Top', shirt: "Men's shirt", mermaid: 'Mermaid', offshoulder: 'Off-shoulder', wshirt: "Women's shirt", trousers: 'Trousers' };
  const SUBS = {
    dress: 'Fitted bodice with bust and waist darts, set-in sleeve and a skirt joined at the waist. Centre back zip.',
    skirt: 'Waistband skirt with back and front darts. Centre back zip and, for straight and pencil, a back slit.',
    top: 'Fitted bodice with a side bust dart and waist darts, and an optional circular peplum. Centre back zip.',
    shirt: 'Classic shirt with back yoke, collar on a stand, buttoned front, cuffs and sleeve pleats.',
    mermaid: 'Floor-length mermaid with princess panels, a sweetheart line under a lace yoke, flared panels at the hem and an optional hip drape. Centre back zip.',
    offshoulder: 'Off-shoulder bodice with an elastic casing, puff sleeves, a waistband and a full gathered or pleated skirt with side pockets and an optional hem border.',
    wshirt: 'Fitted shirt with fish-eye darts, a collar on a stand, button front, flap chest pockets, turned-up cuffs and a curved shirt-tail hem.',
    trousers: 'High-waisted wide-leg trousers on a straight waistband, with in-seam side pockets and a back or side zip.'
  };
  const COLOURS = ['#c0392b', '#1d5fa8', '#f2b705', '#2a7a4b', '#6b2d7a', '#e46c1e', '#202020', '#f3efe6'];
  const ICONS = {
    dress: '<path d="M17 6h10l2 5-3 6 6 21H12l6-21-3-6z"/>',
    skirt: '<path d="M14 9h16l6 27H8z"/><path d="M14 13h16"/>',
    top: '<path d="M16 6h12l7 6-4 4-3-2v8l6 8H12l6-8v-8l-3 2-4-4z"/>',
    shirt: '<path d="M17 6l5 4 5-4 9 5-3 7-4-2v20H15V16l-4 2-3-7z"/><path d="M22 10v26"/>',
    mermaid: '<path d="M17 5h10l1 7-2 7 1 8 7 11H10l7-11 1-8-2-7z"/><path d="M16 12q6 4 12 0"/>',
    offshoulder: '<path d="M9 9q13 3 26 0l2 6-6 1-2 3-1 4 8 15H9l8-15-1-4-2-3-6-1z"/><path d="M15 23h14"/>',
    wshirt: '<path d="M17 6l5 4 5-4 8 4-2 9-4-1v4l2 14H15l2-14v-4l-4 1-2-9z"/><path d="M22 10v26"/>',
    trousers: '<path d="M14 6h16l4 31h-8l-4-20-4 20h-8z"/><path d="M14 10h16"/>'
  };

  /* ---------- state ---------- */
  const fresh = () => ({
    garment: 'dress', units: 'cm', client: '', sample: true,
    w: sizeOf(W_TABLE, 2), men: sizeOf(M_TABLE, 3),
    style: JSON.parse(JSON.stringify(DEFAULT_STYLE)),
    colour: COLOURS[1], print: 'print', fwidth: '150', sa: '1', hem: '3', tab: 'design', zoom: 6
  });
  let state = fresh();
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } } };
  const merge = (s) => { const b = fresh(); if (!s || typeof s !== 'object') return b; Object.assign(b, s); b.w = Object.assign(fresh().w, s.w || {}); b.men = Object.assign(fresh().men, s.men || {}); b.style = Object.assign(fresh().style, s.style || {}); Object.keys(b.style).forEach((k) => { b.style[k] = Object.assign({}, DEFAULT_STYLE[k], (s.style || {})[k] || {}); }); return b; };

  const isMen = () => state.garment === 'shirt';
  const mset = () => (isMen() ? state.men : state.w);
  const toUnit = (cm) => (state.units === 'in' ? Math.round(cm / 2.54 * 100) / 100 : Math.round(cm * 10) / 10);
  const fromUnit = (v) => (state.units === 'in' ? v * 2.54 : v);
  const fmt = (cm, d) => { if (state.units === 'in') return (cm / 2.54).toFixed(d == null ? 1 : d) + ' in'; return (Math.round(cm * 10) / 10).toFixed(d == null ? 1 : d) + ' cm'; };

  /* ---------- form rendering ---------- */
  function renderGarments() {
    $('garments').innerHTML = Object.keys(NAMES).map((k) => '<button type="button" data-g="' + k + '" aria-pressed="' + (state.garment === k) + '"><svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">' + ICONS[k] + '</svg>' + SHORT[k] + '</button>').join('');
  }
  function renderPresets() {
    const opts = isMen() ? M_SIZES.map((c, i) => '<option value="' + i + '">Chest ' + c + ' cm (' + Math.round(c / 2.54) + ' in)</option>') : W_SIZES.map((s, i) => '<option value="' + i + '">UK ' + s + ' / bust ' + W_TABLE.bust[i] + ' cm</option>');
    $('preset').innerHTML = '<option value="">Choose a size…</option>' + opts.join('');
  }
  function renderMeas() {
    const defs = isMen() ? MM : WM, m = mset();
    $('meas').innerHTML = USES[state.garment].map((k) => '<div class="m" id="w_' + k + '"><label for="m_' + k + '">' + defs[k][0] + '</label><div class="unit"><input type="number" inputmode="decimal" step="' + (state.units === 'in' ? 0.25 : 0.5) + '" min="0" id="m_' + k + '" data-k="' + k + '" value="' + toUnit(m[k]) + '"><span>' + (state.units === 'in' ? 'in' : 'cm') + '</span></div><small>' + defs[k][1] + '</small></div>').join('');
    $('uCm').setAttribute('aria-pressed', state.units === 'cm');
    $('uIn').setAttribute('aria-pressed', state.units === 'in');
    $('sampleNote').hidden = !state.sample;
  }
  function renderStyle() {
    const st = state.style[state.garment];
    $('style').innerHTML = STYLE[state.garment].map(([k, label, opts]) => {
      if (opts === 'len') return '<div class="m"><label for="s_' + k + '">' + label + '</label><div class="unit"><input type="number" step="' + (state.units === 'in' ? 0.5 : 1) + '" min="' + (k === 'hemAbove' ? 0 : 2) + '" id="s_' + k + '" data-s="' + k + '" value="' + toUnit(st[k]) + '"><span>' + (state.units === 'in' ? 'in' : 'cm') + '</span></div></div>';
      return '<div class="m"><label for="s_' + k + '">' + label + '</label><select id="s_' + k + '" data-s="' + k + '">' + opts.map(([v, t]) => '<option value="' + v + '"' + (st[k] === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>';
    }).join('');
    if (state.garment === 'top') { const d = $('s_peplumDepth'); if (d) d.closest('.m').hidden = st.peplum === 'none'; }
    if (state.garment === 'offshoulder') { const d = $('s_borderH'); if (d) d.closest('.m').hidden = st.border !== 'yes'; }
    if (state.garment === 'mermaid') { const d = $('s_flareFrom'); if (d) d.closest('.m').hidden = st.flare === 'none'; }
  }
  function renderFabric() {
    $('swatches').innerHTML = COLOURS.map((c) => '<button type="button" data-c="' + c + '" aria-label="Colour ' + c + '" aria-pressed="' + (state.colour === c) + '" style="background:' + c + '"></button>').join('');
    $('print').value = state.print; $('fwidth').value = state.fwidth; $('sa').value = state.sa; $('hem').value = state.hem;
  }
  function renderClients() {
    const list = store.get('cutline.clients') || {};
    const names = Object.keys(list).sort();
    $('saved').innerHTML = '<option value="">' + (names.length ? 'Open a saved client…' : 'No saved clients yet') + '</option>' + names.map((n) => '<option value="' + esc(n) + '">' + esc(n) + '</option>').join('');
    $('client').value = state.client;
  }
  function renderAll() { renderGarments(); renderPresets(); renderMeas(); renderStyle(); renderFabric(); renderClients(); setTab(state.tab); update(); }

  /* ---------- drafting ---------- */
  function options() {
    const st = state.style[state.garment], f = st.fit;
    if (state.garment === 'dress') return { bustEase: { close: 6, regular: 8, relaxed: 12 }[f], waistEase: { close: 2, regular: 4, relaxed: 7 }[f], hipEase: { close: 3, regular: 4, relaxed: 6 }[f], neckline: st.neckline, sleeve: st.sleeve, style: st.style, length: st.length };
    if (state.garment === 'skirt') return { waistEase: 1, hipEase: { close: 2, regular: 3, relaxed: 5 }[f], style: st.style, length: st.length };
    if (state.garment === 'top') return { bustEase: { close: 6, regular: 10, relaxed: 14 }[f], waistEase: { close: 4, regular: 6, relaxed: 10 }[f], neckline: st.neckline, sleeve: st.sleeve, peplum: st.peplum !== 'none', peplumFullness: st.peplum, peplumDepth: st.peplumDepth };
    if (state.garment === 'mermaid') return { bustEase: { close: 4, regular: 6, relaxed: 9 }[f], waistEase: { close: 2, regular: 3, relaxed: 5 }[f], hipEase: { close: 3, regular: 4, relaxed: 6 }[f], kneeEase: { close: 6, regular: 8, relaxed: 12 }[f], neckline: st.neckline, sleeve: st.sleeve, flare: st.flare, flareFrom: st.flareFrom, hemAbove: 2, drape: st.drape, headwrap: st.headwrap === 'yes' };
    if (state.garment === 'offshoulder') return { bustEase: { close: 6, regular: 8, relaxed: 11 }[f], waistEase: { close: 3, regular: 4, relaxed: 6 }[f], offDepth: st.offDepth, bandH: 7, puff: parseFloat(st.puff), sleeveLen: st.sleeveLen, skirt: st.skirt, fullness: parseFloat(st.fullness), border: st.border === 'yes', borderH: st.borderH, hemAbove: 2 };
    if (state.garment === 'wshirt') return { bustEase: { close: 8, regular: 10, relaxed: 14 }[f], waistEase: { close: 4, regular: 6, relaxed: 10 }[f], hipEase: { close: 4, regular: 6, relaxed: 9 }[f], lengthBelow: st.lengthBelow, pockets: st.pockets === 'yes', sleeve: st.sleeve };
    if (state.garment === 'trousers') return { hipEase: { close: 4, regular: 6, relaxed: 9 }[f], legHem: st.legHem, bandH: 5, closure: st.closure, hemAbove: st.hemAbove };
    return { chestEase: { slim: 10, regular: 16, relaxed: 22 }[f], fit: f, pleat: st.pleat === 'yes', pocket: st.pocket === 'yes' };
  }
  function sanity(m) {
    const bad = [];
    USES[state.garment].forEach((k) => { if (!(m[k] > 0)) bad.push(k); });
    const w = [];
    if (!isMen()) {
      if (m.bust && m.waist && USES[state.garment].includes('bust') && m.waist > m.bust + 15) w.push('The waist is much larger than the bust. Check both.');
      if (m.hip && m.waist && m.hip < m.waist - 10) w.push('The hip is much smaller than the waist. Check both.');
      if (m.backWidth && m.bust && m.backWidth > m.bust * 0.5) w.push('Back width looks large for this bust. It is measured across the back only.');
      if (m.armDepth && (m.armDepth < 14 || m.armDepth > 32)) w.push('Armhole depth is usually 18 to 26 cm.');
      if (m.shoulder && (m.shoulder < 9 || m.shoulder > 17)) w.push('Shoulder length is one side only, usually 11 to 14 cm.');
      const u = USES[state.garment];
      if (u.includes('waistToKnee') && m.waistToKnee >= m.waistToFloor - 25) w.push('Waist to knee looks long next to waist to floor. Check both.');
      if (u.includes('knee') && m.knee && m.hip && (m.knee > m.hip || m.knee < m.hip * 0.55)) w.push('Knee round is both knees together, usually about three quarters of the hip.');
      if (u.includes('offShoulder') && m.offShoulder && m.bust && m.offShoulder < m.bust) w.push('Off-shoulder round goes over both upper arms, so it is usually larger than the bust.');
      if (u.includes('bodyRise') && m.bodyRise && (m.bodyRise < 20 || m.bodyRise > 38)) w.push('Body rise is usually 25 to 33 cm.');
      if (u.includes('thigh') && m.thigh && m.hip && m.thigh > m.hip * 0.75) w.push('Thigh is one leg only. Check it.');
    } else {
      if (m.neck && m.chest && m.neck > m.chest * 0.55) w.push('The neck looks large for this chest. Check both.');
    }
    return { bad, w };
  }
  let current = null;
  function draft() {
    const m = mset(), o = options();
    const s = sanity(m);
    USES[state.garment].forEach((k) => { const el = $('w_' + k); if (el) el.classList.toggle('bad', s.bad.includes(k)); });
    if (s.bad.length) return { error: 'Fill in every measurement to draft the pattern.', soft: s.w };
    try { const g = C.garment(state.garment, m, o); g.soft = s.w; return g; } catch (e) { return { error: e.message, soft: s.w }; }
  }
  const drawOpt = () => ({ sa: +state.sa > 0, saWidth: +state.sa, hemWidth: +state.hem, title: (state.client ? state.client + ' · ' : '') + NAMES[state.garment] });

  /* ---------- design sketch (front flat) ---------- */
  function fabricDefs(col) {
    const light = /^#f/i.test(col);
    const ink = light ? '#1d1d1d' : '#ffffff';
    if (state.print === 'stripe') return '<pattern id="fab" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="' + col + '"/><rect width="1.1" height="3" fill="' + ink + '" opacity=".35"/></pattern>';
    if (state.print === 'print') return '<pattern id="fab" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="' + col + '"/><circle cx="2.25" cy="2.25" r="1.8" fill="none" stroke="' + ink + '" stroke-width=".55" opacity=".8"/><circle cx="2.25" cy="2.25" r=".6" fill="' + ink + '" opacity=".8"/><circle cx="6.75" cy="6.75" r="1.8" fill="none" stroke="' + ink + '" stroke-width=".55" opacity=".8"/><path d="M5.4 1.2l2.7 2.7M8.1 1.2L5.4 3.9M0 7.9h2.6" stroke="' + ink + '" stroke-width=".45" opacity=".6"/><circle cx="6.75" cy="6.75" r=".6" fill="' + ink + '" opacity=".8"/></pattern>';
    return '<pattern id="fab" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="' + col + '"/></pattern>';
  }
  const LACE = '<pattern id="lace" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#f4efe4"/><circle cx="1.5" cy="1.5" r="1" fill="none" stroke="#a89a7c" stroke-width=".18"/><circle cx="1.5" cy="1.5" r=".3" fill="#a89a7c"/><circle cx="0" cy="0" r=".35" fill="#a89a7c"/><circle cx="3" cy="3" r=".35" fill="#a89a7c"/></pattern>';
  const pts = (a) => a.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');

  /* sketches for the styles added from photos: return the parts of the front flat */
  function sketchNew(kind, g, m, st, f, fill, sw) {
    const P2 = (x, y) => x.toFixed(2) + ' ' + y.toFixed(2);
    const lace = 'fill="url(#lace)"';
    let body = '', extra = '', sleeves = '', maxY = 0, maxX = 30;
    const nw0 = m.neck / 5 - 0.7, sx = nw0 + m.shoulder * 0.93, sy = 4.5;
    const yA = m.armDepth + 1, yW = m.napeToWaist - 0.5;
    const bh = f.Bust ? f.Bust / 4 : 0, wh = f.Waist / 4;
    const sleevePair = (sl, bic, hemW, fl) => [-1, 1].map((s) => {
      const a = [s * sx, sy], b = [a[0] + s * 0.3 * sl, a[1] + 0.954 * sl];
      maxY = Math.max(maxY, b[1] + 2); maxX = Math.max(maxX, Math.abs(b[0]) + hemW);
      return '<polygon points="' + pts([a, [s * bh, yA], [b[0] - s * hemW * 0.5, b[1] - hemW * 0.15], [b[0] + s * hemW * 0.5, b[1] + hemW * 0.15 - 1], [a[0] + s * bic * 0.6, a[1] + 2]]) + '" ' + fl + ' ' + sw + '/>';
    }).join('');
    if (kind === 'mermaid') {
      const hh = f.Hip / 4, kh = f['Knee (both legs)'] / 4, hw = f.Hem / 4, L = f.Length;
      const yH = yW + m.waistToHip, yK = yW + m.waistToKnee, yHem = yW + L;
      const yF = st.flare === 'none' ? yHem - 1 : Math.min(yK + st.flareFrom, yHem - 8);
      const boat = st.neckline === 'boat', nw = nw0 + (boat ? 3.5 : 0), ny = boat ? 1 : 0, nd = m.neck / 5 + 0.5 + (boat ? -2 : 0);
      const yS = yA + 2, hemX = st.flare === 'none' ? kh : hw;
      const side = (sg) => [[sg * wh, yW], [sg * hh, yH], [sg * kh, yK], [sg * kh, yF], [sg * hemX, yHem]];
      // lace yoke: the whole top of the bodice, then the dress fabric from the sweetheart line down
      body += '<path d="M ' + P2(nw, ny) + ' L ' + P2(sx, sy) + ' Q ' + P2(bh - 1.5, yA - 6) + ' ' + P2(bh, yA) + ' L ' + P2(bh, yS + 2) + ' L ' + P2(-bh, yS + 2) + ' L ' + P2(-bh, yA) + ' Q ' + P2(-bh + 1.5, yA - 6) + ' ' + P2(-sx, sy) + ' L ' + P2(-nw, ny) + ' Q ' + P2(-nw * 0.9, nd) + ' ' + P2(0, nd) + ' Q ' + P2(nw * 0.9, nd) + ' ' + P2(nw, ny) + ' Z" ' + lace + ' ' + sw + '/>';
      const right = side(1).map(([x, y]) => P2(x, y)).join(' L '), left = side(-1).reverse().map(([x, y]) => P2(x, y)).join(' L ');
      body += '<path d="M ' + P2(-bh, yS) + ' Q ' + P2(-bh * 0.5, yA - 5) + ' ' + P2(0, yA + 2.5) + ' Q ' + P2(bh * 0.5, yA - 5) + ' ' + P2(bh, yS) + ' L ' + right + ' Q ' + P2(0, yHem + 1.5) + ' ' + left + ' Z" ' + fill + ' ' + sw + '/>';
      // princess seams
      extra += [-1, 1].map((s) => '<polyline points="' + pts([[s * bh * 0.5, yA - 1.2], [s * wh * 0.45, yW], [s * hh * 0.45, yH], [s * kh * 0.45, yK], [s * kh * 0.45, yF], [s * hemX * 0.5, yHem + 0.8]]) + '" fill="none" ' + sw + '/>').join('');
      if (st.flare !== 'none') extra += [-1, 1].map((s) => [0.2, 0.75].map((t) => '<line x1="' + s * kh * t + '" y1="' + (yF + 3) + '" x2="' + s * hemX * t + '" y2="' + (yHem - 0.5) + '" ' + sw + ' opacity=".45"/>').join('')).join('');
      if (st.drape !== 'none') {
        const s = st.drape === 'left' ? 1 : -1; // her left hip shows on the right of a front view
        const d = [[s * hh * 0.82, yW + 2], [s * (hh + 0.5), yW + 4], [s * (hh + 3), yH + 14], [s * (kh + 5), yK + 8], [s * (kh - 3), yK + 13], [s * hh * 0.55, yH + 8]];
        extra += '<path d="M ' + d.map(([x, y]) => P2(x, y)).join(' L ') + ' Z" ' + fill + ' ' + sw + '/>' + [0.3, 0.6].map((t) => '<line x1="' + (s * hh * (0.85 - t * 0.2)) + '" y1="' + (yW + 3) + '" x2="' + (s * (hh * (0.7 - t * 0.2) + t * 6)) + '" y2="' + (yK + 6 + t * 4) + '" ' + sw + ' opacity=".55"/>').join('');
        maxX = Math.max(maxX, kh + 9);
      }
      if (st.sleeve !== 'none' && f['Sleeve length']) {
        const bic = f.Bicep / 2, hemW = st.sleeve === 'short' ? bic * 0.9 : st.sleeve === 'elbow' ? bic * 0.82 : st.sleeve === 'long' ? (m.wrist + 12) / 2 : bic * 0.65;
        sleeves = sleevePair(f['Sleeve length'], bic, hemW, lace);
      }
      maxY = Math.max(maxY, yHem + 2); maxX = Math.max(maxX, hemX + 4, hh + 4, sx + 4);
      return { body, extra, sleeves, maxY, maxX };
    }
    if (kind === 'offshoulder') {
      const yT = yA - st.offDepth, L = f.Length, yHem = yW + L, bt = yW - 3.5, bb = yW + 3.5;
      const full = parseFloat(st.fullness), skW = wh * (1 + 0.45 * full), puff = parseFloat(st.puff);
      const sl = m.sleeveLength * (st.sleeveLen === 'elbow' ? 0.5 : 0.36), pw = m.upperArm / 4 * (0.9 + puff), bw = m.upperArm * 0.22, bx = bh + 3 + sl * 0.12;
      [-1, 1].forEach((s) => {
        const a = [s * bh * 0.82, yT], c = [s * (bh + pw), yT + sl * 0.35], b1 = [s * (bx + bw * 0.5), yT + sl], b2 = [s * (bx - bw * 0.5), yT + sl + 0.6], u = [s * bh, yA + 1];
        sleeves += '<path d="M ' + P2(a[0], a[1]) + ' Q ' + P2(s * (bh + pw * 0.75), yT - 4) + ' ' + P2(c[0], c[1]) + ' Q ' + P2(s * (bh + pw * 1.0), yT + sl * 0.8) + ' ' + P2(b1[0], b1[1]) + ' L ' + P2(b2[0], b2[1]) + ' Q ' + P2(s * (bh + 0.5), yT + sl * 0.75) + ' ' + P2(u[0], u[1]) + ' Z" ' + fill + ' ' + sw + '/>';
        sleeves += '<polygon points="' + pts([b1, b2, [b2[0] + s * 0.3, b2[1] + 2.6], [b1[0] + s * 0.3, b1[1] + 2.6]]) + '" ' + fill + ' ' + sw + '/>';
        sleeves += [0.35, 0.65].map((t) => { const x = (a[0] + (c[0] - a[0]) * t).toFixed(2); return '<line x1="' + x + '" y1="' + (yT - 0.8).toFixed(2) + '" x2="' + x + '" y2="' + (yT + 2).toFixed(2) + '" ' + sw + ' opacity=".6"/>'; }).join('');
        maxX = Math.max(maxX, bh + pw + 3); maxY = Math.max(maxY, yT + sl + 4);
      });
      body += '<path d="M ' + P2(-bh * 0.86, yT) + ' Q 0 ' + (yT + 1).toFixed(2) + ' ' + P2(bh * 0.86, yT) + ' L ' + P2(bh, yA + 1) + ' L ' + P2(wh, bt) + ' L ' + P2(-wh, bt) + ' L ' + P2(-bh, yA + 1) + ' Z" ' + fill + ' ' + sw + '/>';
      for (let i = -4; i <= 4; i++) extra += '<line x1="' + (i * bh * 0.19).toFixed(2) + '" y1="' + (yT + 0.3).toFixed(2) + '" x2="' + (i * bh * 0.19).toFixed(2) + '" y2="' + (yT + 2.2).toFixed(2) + '" ' + sw + ' opacity=".55"/>';
      body += '<path d="M ' + P2(-wh, bb) + ' L ' + P2(wh, bb) + ' L ' + P2(skW, yHem) + ' Q ' + P2(0, yHem + 3) + ' ' + P2(-skW, yHem) + ' Z" ' + fill + ' ' + sw + '/>';
      body += '<rect x="' + (-wh).toFixed(2) + '" y="' + bt.toFixed(2) + '" width="' + (2 * wh).toFixed(2) + '" height="7" ' + fill + ' ' + sw + '/>';
      const n = st.skirt === 'pleated' ? 9 : 7;
      for (let i = 1; i < n; i++) { const t = -1 + 2 * i / n; extra += '<path d="M ' + P2(t * wh, bb + 0.3) + ' Q ' + P2(t * (wh + skW) * 0.48, (bb + yHem) / 2) + ' ' + P2(t * skW, yHem + (1 - t * t) * 2.6) + '" fill="none" ' + sw + ' opacity="' + (st.skirt === 'pleated' ? '.7' : '.4') + '"/>'; }
      if (st.border === 'yes') {
        const yb = yHem - st.borderH, xb = wh + (skW - wh) * ((yb - bb) / (yHem - bb));
        extra += '<path d="M ' + P2(-xb, yb) + ' Q ' + P2(0, yb + 2) + ' ' + P2(xb, yb) + ' L ' + P2(skW, yHem) + ' Q ' + P2(0, yHem + 3) + ' ' + P2(-skW, yHem) + ' Z" fill="var(--ink)" opacity=".28" ' + sw + '/>';
      }
      extra += [-1, 1].map((s) => '<line x1="' + s * (wh + 1.2) + '" y1="' + (bb + 3) + '" x2="' + s * (wh + 2.6) + '" y2="' + (bb + 15) + '" ' + sw + ' stroke-dasharray="0.8 .6"/>').join('');
      maxY = Math.max(maxY, yHem + 3); maxX = Math.max(maxX, skW + 3);
      return { body, extra, sleeves, maxY, maxX };
    }
    if (kind === 'wshirt') {
      const hh = f.Hip / 4, yC = yW + st.lengthBelow, yS = yC - 6, nw = nw0;
      const bic = f.Bicep / 2, slen = f['Sleeve length'], hemW = bic * (st.sleeve === 'short' ? 0.92 : 0.84);
      sleeves = sleevePair(slen, bic, hemW, fill);
      [-1, 1].forEach((s) => { const b = [s * sx + s * 0.3 * slen, sy + 0.954 * slen]; sleeves += '<polygon points="' + pts([[b[0] - s * hemW * 0.5, b[1] - hemW * 0.15 - 4], [b[0] + s * hemW * 0.5 + s * 0.4, b[1] + hemW * 0.15 - 5], [b[0] + s * hemW * 0.5, b[1] + hemW * 0.15 - 1], [b[0] - s * hemW * 0.5, b[1] - hemW * 0.15]]) + '" ' + fill + ' ' + sw + '/>'; });
      body = '<path d="M ' + P2(nw, 0) + ' L ' + P2(sx, sy) + ' L ' + P2(bh, yA) + ' L ' + P2(wh, yW) + ' L ' + P2(hh, yS) + ' Q ' + P2(hh * 0.55, yC + 0.5) + ' ' + P2(0, yC) + ' Q ' + P2(-hh * 0.55, yC + 0.5) + ' ' + P2(-hh, yS) + ' L ' + P2(-wh, yW) + ' L ' + P2(-bh, yA) + ' L ' + P2(-sx, sy) + ' L ' + P2(-nw, 0) + ' Z" ' + fill + ' ' + sw + '/>';
      extra += '<polygon points="' + pts([[-nw - 0.5, -2.2], [nw + 0.5, -2.2], [nw + 0.8, 1], [0.3, 3.6], [-0.3, 3.6], [-nw - 0.8, 1]]) + '" ' + fill + ' ' + sw + '/>';
      extra += '<polygon points="' + pts([[0, 2.2], [nw + 1.6, -1.6], [nw + 2.4, 5.6], [2.2, 7.5]]) + '" ' + fill + ' ' + sw + '/><polygon points="' + pts([[0, 2.2], [-nw - 1.6, -1.6], [-nw - 2.4, 5.6], [-2.2, 7.5]]) + '" ' + fill + ' ' + sw + '/>';
      extra += '<line x1="-1.5" y1="7" x2="-1.5" y2="' + (yC + 0.2) + '" ' + sw + '/><line x1="1.5" y1="7" x2="1.5" y2="' + (yC + 0.2) + '" ' + sw + ' stroke-dasharray="0.6 .5"/>';
      for (let i = 0; i < 6; i++) extra += '<circle cx="0" cy="' + (9 + i * (yC - 17) / 5).toFixed(2) + '" r="0.5" fill="var(--bg)" ' + sw + '/>';
      // fish-eye darts
      extra += [-1, 1].map((s) => { const x = s * bh * 0.45; return '<path d="M ' + P2(x, yA + 7) + ' Q ' + P2(x + 0.8, yW) + ' ' + P2(x, yW + 9) + ' M ' + P2(x, yA + 7) + ' Q ' + P2(x - 0.8, yW) + ' ' + P2(x, yW + 9) + '" fill="none" ' + sw + ' stroke-dasharray="0.8 .6"/>'; }).join('');
      if (st.pockets === 'yes') extra += [-1, 1].map((s) => { const x0 = s * bh * 0.45 - 5, y0 = yA - 6; return '<rect x="' + x0.toFixed(2) + '" y="' + y0.toFixed(2) + '" width="10" height="10" fill="none" ' + sw + '/><path d="M ' + P2(x0 - 0.4, y0) + ' h 10.8 v 3 l -5.4 1.4 l -5.4 -1.4 Z" ' + fill + ' ' + sw + '/>'; }).join('');
      maxY = Math.max(maxY, yC + 2); maxX = Math.max(maxX, hh + 4, sx + 4);
      return { body, extra, sleeves, maxY, maxX, minY: -4 };
    }
    // wide-leg trousers
    const hh = f.Hip / 4, yH = m.waistToHip, rise = f['Body rise'], L = f['Outside leg'], lh = f['Leg at the hem'] / 2, gap = 1.2;
    body = '<path d="M ' + P2(-wh, 0) + ' L ' + P2(wh, 0) + ' Q ' + P2(hh + 0.3, yH * 0.55) + ' ' + P2(hh, yH) + ' L ' + P2(gap + lh, L) + ' L ' + P2(gap, L) + ' L ' + P2(0, rise + 2) + ' L ' + P2(-gap, L) + ' L ' + P2(-gap - lh, L) + ' L ' + P2(-hh, yH) + ' Q ' + P2(-hh - 0.3, yH * 0.55) + ' ' + P2(-wh, 0) + ' Z" ' + fill + ' ' + sw + '/>';
    extra += '<line x1="' + (-wh) + '" y1="5" x2="' + wh + '" y2="5" ' + sw + '/>';
    extra += [-1, 1].map((s) => '<line x1="' + s * (gap + lh / 2) + '" y1="' + (yH + 2) + '" x2="' + s * (gap + lh / 2) + '" y2="' + (L - 1) + '" ' + sw + ' opacity=".35"/><line x1="' + s * (wh + 0.4) + '" y1="7" x2="' + s * (hh - 0.3) + '" y2="' + (yH - 2) + '" ' + sw + ' stroke-dasharray="0.8 .6"/>').join('');
    if (st.closure === 'side') extra += '<line x1="' + (wh + 0.6) + '" y1="5" x2="' + (hh - 0.2) + '" y2="' + (yH - 4) + '" ' + sw + ' stroke-width="0.5"/>';
    return { body, extra, sleeves, maxY: L + 2, maxX: gap + lh + 4, minY: -4 };
  }
  function sketch(g) {
    const m = mset(), st = state.style[state.garment], f = g.finished, kind = state.garment;
    const stroke = 'var(--ink)';
    let body = '', extra = '', sleeves = '', minY = -4, maxY = 0, maxX = 30;
    const sw = 'stroke="' + stroke + '" stroke-width="0.35" stroke-linejoin="round" stroke-linecap="round"';
    const fill = 'fill="url(#fab)"';
    const mirror = (half) => half.concat(half.slice().reverse().map(([x, y]) => [-x, y]));
    if (['mermaid', 'offshoulder', 'wshirt', 'trousers'].includes(kind)) {
      const r = sketchNew(kind, g, m, st, f, fill, sw);
      body = r.body; extra = r.extra; sleeves = r.sleeves; maxY = r.maxY; maxX = r.maxX; if (r.minY != null) minY = r.minY;
    } else if (kind === 'skirt') {
      const wh = f.Waist / 4, hh = f.Hip / 4, L = st.length, hemH = f.Hem / 4;
      const half = [[wh, 0], [wh, 3], [hh, 3 + m.waistToHip], [hemH, L + 3]];
      body = '<polygon points="' + pts(mirror(half)) + '" ' + fill + ' ' + sw + '/>' +
        '<polyline points="' + pts([[-wh, 3], [wh, 3]]) + '" fill="none" ' + sw + '/>' +
        [-1, 1].map((s) => '<line x1="' + s * wh * 0.42 + '" y1="3" x2="' + s * wh * 0.42 + '" y2="12" ' + sw + ' stroke-dasharray="0.8 .6"/>').join('');
      maxY = L + 3; maxX = Math.max(hemH, hh) + 4;
    } else if (kind === 'shirt') {
      const nw = m.neck / 5 - 0.5, sx = nw + 14.5, sy = 5, ch = f.Chest / 4, yA = m.scyeDepth + 3, L = f['Shirt length (CB)'] - 2, wi = st.fit === 'slim' ? 2 : 0;
      const half = [[nw, 0], [sx, sy], [ch, yA], [ch - wi, m.napeToWaist], [ch - wi * 0.4, L - 5]];
      const bodyPts = mirror(half).concat([]);
      body = '<path d="M ' + pts(half.slice().reverse().map(([x, y]) => [x, y]).slice(0, 1)) + '"/>';
      const sl = f['Sleeve + cuff'], bic = f.Bicep / 2, cuff = f.Cuff / 2;
      [-1, 1].forEach((s) => {
        const a = [s * sx, sy], dir = [s * 0.32, 0.95];
        const b = [a[0] + dir[0] * sl, a[1] + dir[1] * sl];
        const p = [[a[0], a[1]], [s * ch, yA], [b[0] - s * 0.2 * cuff, b[1] - 5], [b[0] + s * cuff * 0.9, b[1] - 6.5], [a[0] + s * bic * 0.85, a[1] + 1]];
        sleeves += '<polygon points="' + pts([[a[0], a[1]], [s * ch, yA], [b[0] - s * cuff * 0.5, b[1] - 6], [b[0] + s * cuff * 0.5, b[1] - 6.5], [a[0] + s * bic * 0.7, a[1] + 1.5]]) + '" ' + fill + ' ' + sw + '/>';
        sleeves += '<polygon points="' + pts([[b[0] - s * cuff * 0.5, b[1] - 6], [b[0] + s * cuff * 0.5, b[1] - 6.5], [b[0] + s * cuff * 0.5 + s * 0.3, b[1]], [b[0] - s * cuff * 0.5 + s * 0.3, b[1] + 0.5]]) + '" ' + fill + ' ' + sw + '/>';
        maxY = Math.max(maxY, b[1] + 1); maxX = Math.max(maxX, Math.abs(b[0]) + cuff + 2);
        void p;
      });
      const hem = 'Q ' + (ch * 0.5).toFixed(2) + ' ' + (L + 1).toFixed(2) + ' 0 ' + (L + 1).toFixed(2) + ' Q ' + (-ch * 0.5).toFixed(2) + ' ' + (L + 1).toFixed(2) + ' ' + (-(ch - wi * 0.4)).toFixed(2) + ' ' + (L - 5).toFixed(2);
      body = '<path d="M ' + nw + ' 0 L ' + sx + ' ' + sy + ' L ' + ch + ' ' + yA + ' L ' + (ch - wi) + ' ' + m.napeToWaist + ' L ' + (ch - wi * 0.4) + ' ' + (L - 5) + ' ' + hem + ' L ' + (-(ch - wi)) + ' ' + m.napeToWaist + ' L ' + (-ch) + ' ' + yA + ' L ' + (-sx) + ' ' + sy + ' L ' + (-nw) + ' 0 Z" ' + fill + ' ' + sw + '/>';
      void bodyPts;
      // collar, placket, buttons, pocket
      extra += '<polygon points="' + pts([[-nw - 0.5, -2.2], [nw + 0.5, -2.2], [nw + 0.8, 1], [0.3, 3.6], [-0.3, 3.6], [-nw - 0.8, 1]]) + '" ' + fill + ' ' + sw + '/>';
      extra += '<polygon points="' + pts([[0, 2.2], [nw + 1.6, -1.6], [nw + 2.4, 5.6], [2.2, 7.5]]) + '" ' + fill + ' ' + sw + '/><polygon points="' + pts([[0, 2.2], [-nw - 1.6, -1.6], [-nw - 2.4, 5.6], [-2.2, 7.5]]) + '" ' + fill + ' ' + sw + '/>';
      extra += '<line x1="-1.75" y1="7" x2="-1.75" y2="' + (L + 0.6) + '" ' + sw + '/><line x1="1.75" y1="7" x2="1.75" y2="' + (L + 0.6) + '" ' + sw + ' stroke-dasharray="0.6 .5"/>';
      for (let i = 0; i < 6; i++) extra += '<circle cx="0" cy="' + (9 + i * (L - 25) / 5).toFixed(2) + '" r="0.55" fill="var(--bg)" ' + sw + '/>';
      if (st.pocket === 'yes') extra += '<path d="M ' + (-nw - 9) + ' ' + (yA - 6) + ' h 9 v 10 l -4.5 1.4 l -4.5 -1.4 Z" fill="none" ' + sw + '/>';
      maxY = Math.max(maxY, L + 2); maxX = Math.max(maxX, ch + 4); minY = -4;
    } else {
      const neck = st.neckline, nw0 = m.neck / 5 - 0.7;
      const widen = { scoop: 2, v: 1, boat: 3.5 }[neck] || 0, low = { scoop: 5, v: 10, boat: -2 }[neck] || 0;
      const nw = nw0 + widen, nd = m.neck / 5 + 0.5 + low, sx = nw0 + m.shoulder * 0.93, sy = 4.5;
      const bh = f.Bust / 4, wh = f.Waist / 4, yA = m.armDepth + 1, yW = m.napeToWaist - 0.5;
      let half = [[nw, widen * 0.3], [sx, sy], [bh, yA], [wh, yW]];
      let lower = '';
      if (kind === 'dress') {
        const hh = f.Hip / 4, hem = f.Hem / 4, L = st.length;
        half = half.concat([[hh, yW + m.waistToHip], [hem, yW + L]]);
        lower = '<line x1="' + (-wh) + '" y1="' + yW + '" x2="' + wh + '" y2="' + yW + '" ' + sw + '/>' + [-1, 1].map((s) => '<line x1="' + s * 9 + '" y1="' + (yW + 0.1) + '" x2="' + s * 9 + '" y2="' + (yW + 11) + '" ' + sw + ' stroke-dasharray="0.8 .6"/>').join('');
        maxY = yW + L;
      } else if (st.peplum !== 'none') {
        const d = st.peplumDepth, flare = st.peplum === 'full' ? d * 0.75 : d * 0.4;
        half = half.concat([[wh + flare, yW + d]]);
        lower = '<line x1="' + (-wh) + '" y1="' + yW + '" x2="' + wh + '" y2="' + yW + '" ' + sw + '/>' + [0.35, 0.7].map((t) => [-1, 1].map((s) => '<path d="M ' + s * wh * t + ' ' + (yW + 1) + ' Q ' + s * (wh * t + flare * t * 0.6) + ' ' + (yW + d * 0.6) + ' ' + s * (wh * t + flare * t * 1.05) + ' ' + (yW + d - 0.3) + '" fill="none" ' + sw + ' opacity=".55"/>').join('')).join('');
        maxY = yW + d; maxX = Math.max(maxX, wh + flare + 4);
      } else maxY = yW;
      const poly = mirror(half);
      // cut out the neckline
      const neckPath = neck === 'v' ? 'L 0 ' + nd + ' L ' : 'Q ' + (-nw * 0.9) + ' ' + nd + ' 0 ' + nd + ' Q ' + (nw * 0.9) + ' ' + nd + ' ';
      const right = half.map(([x, y]) => x.toFixed(2) + ' ' + y.toFixed(2)).join(' L ');
      const left = half.slice().reverse().map(([x, y]) => (-x).toFixed(2) + ' ' + y.toFixed(2)).join(' L ');
      const hemY = half[half.length - 1][1];
      const hemC = (kind !== 'dress' && st.peplum !== 'none') ? ' Q 0 ' + (hemY + 2).toFixed(2) + ' ' : ' L ';
      body = '<path d="M ' + right + hemC + left.replace(/^([^ ]+ [^ ]+)/, '$1') + ' L ' + (-nw).toFixed(2) + ' ' + (widen * 0.3).toFixed(2) + ' ' + neckPath + nw.toFixed(2) + ' ' + (widen * 0.3).toFixed(2) + ' Z" ' + fill + ' ' + sw + '/>' + lower;
      void poly;
      // bust darts
      extra += [-1, 1].map((s) => '<line x1="' + s * bh + '" y1="' + (yA + 3) + '" x2="' + s * (bh - 6) + '" y2="' + (yA + 2) + '" ' + sw + '/><line x1="' + s * 9 + '" y1="' + yW + '" x2="' + s * 9 + '" y2="' + (yA + 4) + '" ' + sw + '/>').join('');
      if (st.sleeve !== 'none') {
        const sl = f['Sleeve length'], bic = f.Bicep / 2, tilt = 0.3;
        const hemW = st.sleeve === 'short' ? bic * 0.9 : st.sleeve === 'elbow' ? bic * 0.82 : st.sleeve === 'long' ? (m.wrist + 12) / 2 : bic * 0.65;
        [-1, 1].forEach((s) => {
          const a = [s * sx, sy], dir = [s * tilt, 0.954];
          const b = [a[0] + dir[0] * sl, a[1] + dir[1] * sl];
          sleeves += '<polygon points="' + pts([a, [s * bh, yA], [b[0] - s * hemW * 0.5, b[1] - hemW * 0.15], [b[0] + s * hemW * 0.5, b[1] + hemW * 0.15 - 1], [a[0] + s * bic * 0.6, a[1] + 2]]) + '" ' + fill + ' ' + sw + '/>';
          maxY = Math.max(maxY, b[1] + 2); maxX = Math.max(maxX, Math.abs(b[0]) + hemW);
        });
      }
      maxX = Math.max(maxX, (f.Hem || f.Bust) / 4 + 4, sx + 4);
    }
    const W = maxX * 2 + 4, H = maxY - minY + 6;
    return '<svg viewBox="' + (-W / 2) + ' ' + (minY - 2) + ' ' + W + ' ' + H + '" role="img" aria-label="Front flat sketch"><defs>' + fabricDefs(state.colour) + LACE + '</defs>' + sleeves + body + extra + '</svg>';
  }

  /* ---------- pattern view ---------- */
  const SCREEN_COLORS = { cut: 'var(--ink)', stitch: 'var(--soft)', mark: 'var(--soft)', dart: 'var(--red)', notch: 'var(--red)', grain: 'var(--blue)', label: 'var(--ink)' };
  const PRINT_COLORS = { cut: '#111111', stitch: '#444444', mark: '#444444', dart: '#d1342f', notch: '#d1342f', grain: '#1f4fd6', label: '#111111' };
  function patternSVG(g, forFile) {
    const lay = C.layout(g.pieces, drawOpt(), 110);
    const s = C.svgString(lay, { colors: forFile ? PRINT_COLORS : SCREEN_COLORS });
    return { lay, s };
  }
  function fileSVG(g) {
    const { lay, s } = patternSVG(g, true);
    const title = esc(drawOpt().title) + ' · Cutline · full size, 1 unit = 1 cm';
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="' + s.w.toFixed(2) + 'cm" height="' + (s.h + 2).toFixed(2) + 'cm" viewBox="0 0 ' + s.w.toFixed(2) + ' ' + (s.h + 2).toFixed(2) + '"><rect width="100%" height="100%" fill="#ffffff"/><text x="2" y="' + (s.h + 1.2).toFixed(2) + '" font-size="0.6" font-family="Arial, sans-serif" fill="#111">' + title + '</text>' + s.body + '</svg>';
    void lay;
  }

  /* ---------- PDF ---------- */
  const PAPERS = { a4: [21, 29.7], letter: [21.59, 27.94] };
  function drawPrims(doc, items, ox, oy, tile) {
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    items.forEach((it) => {
      const bx = it.box.x0 + it.dx - ox, by = it.box.y0 + it.dy - oy;
      if (tile && (bx > tile.w || by > tile.h || bx + it.box.w < 0 || by + it.box.h < 0)) return;
      it.prims.forEach((p) => {
        const c = hex(PRINT_COLORS[p.role] || '#111111');
        const X = (q) => q.x + it.dx - ox, Y = (q) => q.y + it.dy - oy;
        if (p.t === 'poly') {
          doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(p.w);
          doc.setLineDashPattern(p.dash === 'dot' ? [0.08, 0.25] : p.dash === 'dashdot' ? [1, 0.3, 0.15, 0.3] : p.dash ? [0.5, 0.3] : [], 0);
          const d = []; for (let i = 1; i < p.pts.length; i++) d.push([p.pts[i].x - p.pts[i - 1].x, p.pts[i].y - p.pts[i - 1].y]);
          doc.lines(d, X(p.pts[0]), Y(p.pts[0]), [1, 1], 'S', !!p.closed);
        } else if (p.t === 'dot') { doc.setFillColor(c[0], c[1], c[2]); doc.circle(X(p.p), Y(p.p), p.r, 'F'); }
        else if (p.t === 'circle') { doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(p.w); doc.setLineDashPattern([], 0); doc.circle(X(p.p), Y(p.p), p.r, 'S'); }
        else if (p.t === 'text') {
          doc.setTextColor(c[0], c[1], c[2]); doc.setFont('helvetica', p.bold ? 'bold' : 'normal'); doc.setFontSize(p.size * 28.35 * 0.95);
          const tw = doc.getTextWidth(p.text), r = (p.rot || 0) * Math.PI / 180;
          let x = X(p.p), y = Y(p.p);
          if (p.anchor === 'middle') { x -= Math.cos(r) * tw / 2; y -= Math.sin(r) * tw / 2; }
          doc.text(p.text, x, y, p.rot ? { angle: -p.rot } : undefined);
        }
      });
    });
    doc.setLineDashPattern([], 0);
  }
  function makePDF(mode) {
    const g = current; const JS = window.jspdf && window.jspdf.jsPDF;
    if (!JS) throw new Error('The PDF library did not load. Reload the page and try again.');
    const opt = drawOpt();
    if (mode === 'full') {
      const lay = C.layout(g.pieces, opt, 110);
      const W = lay.w + 2, H = lay.h + 4;
      const doc = new JS({ unit: 'cm', format: [W, H], orientation: W > H ? 'l' : 'p' });
      drawPrims(doc, lay.items, -1, -1);
      doc.setFontSize(14); doc.setTextColor(17, 17, 17); doc.text(opt.title + ' · full size · check the 5 cm square', 1, H - 1.2);
      doc.setDrawColor(17, 17, 17); doc.setLineWidth(0.04); doc.rect(W - 8, 2, 5, 5);
      return doc.output('arraybuffer');
    }
    const [pw, ph] = PAPERS[mode], m = 1, cw = pw - 2 * m, ch = ph - 2 * m;
    const widest = Math.max(...g.pieces.map((pc) => C.primitives(pc, opt).box.w));
    const lay = C.layout(g.pieces, opt, Math.max(widest + 6, cw * 3), 2);
    const cols = Math.ceil(lay.w / cw), rows = Math.ceil(lay.h / ch);
    const doc = new JS({ unit: 'cm', format: mode === 'a4' ? 'a4' : 'letter', orientation: 'p' });
    // cover page
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(17, 17, 17);
    doc.text(opt.title, m, 2.2);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
    const lines = [
      'Print every page at 100% / "Actual size". Do not use "Fit to page".',
      'Check the test square: it must measure 5 cm (and the bar 2 inches).',
      'Trim the right and bottom margins, then match the page frames edge to edge',
      'by their letters and numbers (A1 sits left of A2, above B1). Tape and cut.',
      'Seam allowance: ' + (opt.sa ? opt.saWidth + ' cm, hem ' + opt.hemWidth + ' cm' : 'not included') + '. Pages: ' + rows + ' rows x ' + cols + ' columns.',
      'Pieces: ' + g.pieces.map((p) => p.name + ' (' + p.cut + ')').join('; ')
    ];
    let y = 3.2;
    lines.forEach((t) => { doc.splitTextToSize(t, cw).forEach((s) => { doc.text(s, m, y); y += 0.55; }); });
    doc.setLineWidth(0.04); doc.rect(m, y + 0.4, 5, 5); doc.text('5 cm', m + 1.7, y + 3.1);
    doc.rect(m + 7, y + 0.4, 5.08, 1); doc.text('2 inches', m + 8.4, y + 1.1);
    // tile map
    const mapY = y + 7, sc = Math.min(cw / (cols * cw), (ph - mapY - m) / (rows * ch));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { doc.rect(m + c * cw * sc, mapY + r * ch * sc, cw * sc, ch * sc); doc.setFontSize(8); doc.text(String.fromCharCode(65 + r) + (c + 1), m + c * cw * sc + 0.15, mapY + r * ch * sc + 0.4); }
    doc.saveGraphicsState && doc.saveGraphicsState();
    const items = lay.items.map((it) => Object.assign({}, it, { prims: it.prims.filter((p) => p.t !== 'text') }));
    // tiny preview of the layout on the map
    items.forEach((it) => { const o = it.prims.find((p) => p.role === 'cut'); if (!o) return; const d = []; for (let i = 1; i < o.pts.length; i++) d.push([(o.pts[i].x - o.pts[i - 1].x) * sc, (o.pts[i].y - o.pts[i - 1].y) * sc]); doc.setLineWidth(0.02); doc.lines(d, m + (o.pts[0].x + it.dx) * sc, mapY + (o.pts[0].y + it.dy) * sc, [1, 1], 'S', true); });
    doc.restoreGraphicsState && doc.restoreGraphicsState();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      doc.addPage();
      const ox = c * cw - m, oy = r * ch - m;
      doc.saveGraphicsState(); doc.rect(m, m, cw, ch, null); doc.clip(); doc.discardPath();
      drawPrims(doc, lay.items, ox, oy, { w: pw, h: ph });
      doc.restoreGraphicsState();
      doc.setDrawColor(150, 150, 150); doc.setLineWidth(0.02); doc.setLineDashPattern([], 0); doc.rect(m, m, cw, ch);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(120, 120, 120);
      const lab = String.fromCharCode(65 + r) + (c + 1);
      doc.text(lab, pw / 2, m - 0.3, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7);
      doc.text(opt.title + ' · page ' + lab + ' · 5 cm grid marks on the frame', m, ph - 0.4);
      // ticks every 5 cm on the frame, to align sheets
      for (let x = 5 - ((c * cw) % 5); x < cw; x += 5) { doc.line(m + x, m, m + x, m + 0.3); doc.line(m + x, m + ch, m + x, m + ch - 0.3); }
      for (let yy = 5 - ((r * ch) % 5); yy < ch; yy += 5) { doc.line(m, m + yy, m + 0.3, m + yy); doc.line(m + cw, m + yy, m + cw - 0.3, m + yy); }
    }
    return doc.output('arraybuffer');
  }

  /* ---------- update ---------- */
  let dl = null;
  function update() {
    const g = draft();
    const warn = [];
    if (g.soft && g.soft.length) warn.push(...g.soft);
    if (g.error) {
      $('warn').textContent = g.error + (warn.length ? ' ' + warn.join(' ') : '');
      current = null; setDlEnabled(false); return;
    }
    current = g;
    if (g.warnings.length) warn.push('Seams that should match differ: ' + g.warnings.join('; ') + '. Check the measurements.');
    $('warn').textContent = warn.join(' ');
    $('gTitle').textContent = NAMES[state.garment];
    $('gSub').textContent = SUBS[state.garment];
    $('sketch').innerHTML = sketch(g);
    const body = mset();
    const bodyKey = { Bust: 'bust', Waist: 'waist', Hip: 'hip', Chest: 'chest', Bicep: isMen() ? null : 'upperArm', 'Knee (both legs)': 'knee', 'Body rise': 'bodyRise' };
    $('finished').innerHTML = '<tr><th></th><th class="n">Body</th><th class="n">Garment</th><th class="n">Ease</th></tr>' + Object.entries(g.finished).map(([k, v]) => {
      const bk = bodyKey[k], b = bk ? body[bk] : null;
      return '<tr><td>' + esc(k) + '</td><td class="n">' + (b ? fmt(b) : '') + '</td><td class="n">' + fmt(v) + '</td><td class="n">' + (b ? fmt(v - b) : '') + '</td></tr>';
    }).join('');
    $('checks').innerHTML = Object.entries(g.checks).map(([k, v]) => {
      if (v.length < 2) return '<tr><td>' + esc(k) + '</td><td class="n">' + fmt(v[0]) + '</td></tr>';
      const d = v[0] - v[1], isSleeve = /^Sleeve/.test(k);
      const good = isSleeve ? d > 0.5 && d < 5 : Math.abs(d) <= 1.2;
      const txt = isSleeve ? fmt(d) + ' ease' : Math.abs(d) < 0.05 ? 'match' : fmt(Math.abs(d), 1) + ' apart';
      return '<tr><td>' + esc(k) + '</td><td class="n">' + fmt(v[0]) + ' / ' + fmt(v[1]) + '</td><td class="n ' + (good ? 'ok' : 'warn') + '">' + txt + '</td></tr>';
    }).join('');
    const est = C.fabricEstimate(g.pieces, drawOpt(), +state.fwidth);
    const metres = est.length / 100;
    $('fabric').textContent = state.units === 'in' ? (est.length / 91.44).toFixed(1) + ' yd' : metres.toFixed(1) + ' m';
    $('fabricNote').textContent = 'Rough estimate for ' + state.fwidth + ' cm fabric folded in half, plain fabric with no nap. Add extra to match a print or stripe.' + (est.tooWide.length ? ' ' + est.tooWide.join(', ') + ' is wider than the folded fabric, so it needs open fabric or a seam.' : '');
    $('method').innerHTML = g.method.concat(g.cutList || [], ['Seam allowance ' + (+state.sa ? fmt(+state.sa) : 'not added') + ', hem ' + fmt(+state.hem) + ' (curved hems get 1 cm).', 'Ease added to the body: see the Finished garment table. Change Fit to adjust it.']).map((t) => '<li>' + esc(t) + '</li>').join('');
    renderSheet();
    setDlEnabled(true);
    save();
  }
  function renderSheet() {
    if (!current) return;
    const { s } = patternSVG(current, false);
    const z = state.zoom;
    $('sheet').innerHTML = '<svg width="' + (s.w * z).toFixed(0) + '" height="' + (s.h * z).toFixed(0) + '" viewBox="0 0 ' + s.w.toFixed(2) + ' ' + s.h.toFixed(2) + '" role="img" aria-label="Pattern pieces">' + s.body + '</svg>';
    $('pieceCount').textContent = current.pieces.length + ' pieces · sheet ' + fmt(s.w, 0) + ' × ' + fmt(s.h, 0);
    $('zoom').value = z;
  }
  function setTab(t) {
    state.tab = t;
    $('vDesign').hidden = t !== 'design'; $('vPattern').hidden = t !== 'pattern';
    $('tDesign').setAttribute('aria-pressed', t === 'design'); $('tPattern').setAttribute('aria-pressed', t === 'pattern');
    $('tDesign').setAttribute('aria-selected', t === 'design'); $('tPattern').setAttribute('aria-selected', t === 'pattern');
  }
  function save() { store.set('cutline.state', state); }
  function setDlEnabled(on) { ['dA4', 'dLetter', 'dFull', 'dSvg', 'cSvg'].forEach((id) => { $(id).disabled = !on; }); }
  const fileBase = () => ((state.client || 'client').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'client') + '-' + state.garment;

  /* ---------- events ---------- */
  $('garments').addEventListener('click', (e) => { const b = e.target.closest('button[data-g]'); if (!b) return; state.garment = b.dataset.g; renderGarments(); renderPresets(); renderMeas(); renderStyle(); update(); });
  $('meas').addEventListener('input', (e) => { const k = e.target.dataset.k; if (!k) return; const v = parseFloat(e.target.value); mset()[k] = isFinite(v) ? fromUnit(v) : NaN; if (state.sample) { state.sample = false; $('sampleNote').hidden = true; } update(); });
  $('style').addEventListener('input', (e) => { const k = e.target.dataset.s; if (!k) return; const st = state.style[state.garment]; if (e.target.type === 'number') { const v = parseFloat(e.target.value); if (!(v > 0 || (k === 'hemAbove' && v === 0))) return; st[k] = fromUnit(v); } else st[k] = e.target.value; if (k === 'peplum' || k === 'border' || k === 'flare') renderStyle(); update(); });
  $('uCm').onclick = () => { state.units = 'cm'; renderMeas(); renderStyle(); update(); };
  $('uIn').onclick = () => { state.units = 'in'; renderMeas(); renderStyle(); update(); };
  $('preset').onchange = (e) => { if (e.target.value === '') return; const i = +e.target.value; if (isMen()) state.men = sizeOf(M_TABLE, i); else state.w = sizeOf(W_TABLE, i); state.sample = false; renderMeas(); update(); e.target.value = ''; };
  $('swatches').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (!b) return; state.colour = b.dataset.c; renderFabric(); update(); });
  ['print', 'fwidth', 'sa', 'hem'].forEach((id) => { $(id).onchange = (e) => { state[id] = e.target.value; update(); }; });
  $('client').addEventListener('input', (e) => { state.client = e.target.value; update(); });
  $('saveClient').onclick = () => {
    const name = state.client.trim(); if (!name) { $('client').focus(); $('dlMsg').textContent = 'Type the client\'s name first, then press Save.'; return; }
    const list = store.get('cutline.clients') || {};
    list[name] = { garment: state.garment, w: state.w, men: state.men, style: state.style, colour: state.colour, print: state.print, saved: new Date().toLocaleString() };
    store.set('cutline.clients', list); renderClients(); $('saved').value = name; $('dlMsg').textContent = 'Saved ' + name + ' in this browser.';
  };
  $('delClient').onclick = () => { const name = $('saved').value || state.client.trim(); const list = store.get('cutline.clients') || {}; if (!list[name]) { $('dlMsg').textContent = 'Pick a saved client to delete.'; return; } delete list[name]; store.set('cutline.clients', list); renderClients(); $('dlMsg').textContent = 'Deleted ' + name + ' from this browser.'; };
  $('saved').onchange = (e) => { const list = store.get('cutline.clients') || {}; const c = list[e.target.value]; if (!c) return; state = merge(Object.assign({}, state, c, { client: e.target.value, sample: false })); renderAll(); $('saved').value = e.target.value; };
  $('tDesign').onclick = () => { setTab('design'); save(); };
  $('tPattern').onclick = () => { setTab('pattern'); renderSheet(); save(); };
  $('zoom').oninput = (e) => { state.zoom = +e.target.value; renderSheet(); save(); };

  async function offer(kind) {
    if (!current) return;
    const msg = $('dlMsg');
    try {
      let data, name;
      if (kind === 'svg') { data = fileSVG(current); name = fileBase() + '-pattern.svg'; }
      else { msg.textContent = 'Building the PDF…'; data = new Blob([makePDF(kind)], { type: 'application/pdf' }); name = fileBase() + '-pattern-' + (kind === 'full' ? 'full-size' : kind) + '.pdf'; }
      if (!dl) { msg.textContent = 'Downloads are not available in this view. Use Copy SVG instead.'; return; }
      await dl.save({ filename: name, data });
      msg.textContent = 'Saved ' + name + '.';
    } catch (e) {
      const code = e && e.code;
      msg.textContent = code === 'declined' ? 'Download cancelled.' : code === 'rate_limited' ? 'A download is already waiting for your answer. Try again in a moment.' : code === 'host_unavailable' ? 'This app cannot save files. Open the page in a browser or on a computer to download.' : 'The file could not be saved' + (e && e.message ? ': ' + e.message : '.');
    }
  }
  $('dA4').onclick = () => offer('a4');
  $('dLetter').onclick = () => offer('letter');
  $('dFull').onclick = () => offer('full');
  $('dSvg').onclick = () => offer('svg');
  $('cSvg').onclick = () => {
    if (!current) return;
    const txt = fileSVG(current);
    navigator.clipboard.writeText(txt).then(() => { $('dlMsg').textContent = 'SVG copied. Paste it into a text file and save it with the .svg ending.'; }, () => { $('dlMsg').textContent = 'Copying was blocked in this view.'; });
  };

  /* ---------- boot ---------- */
  const start = (data) => {
    state = merge(data && data.garment ? data : store.get('cutline.state'));
    renderAll();
  };
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => state);
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);

  if (window.claude && window.claude.use) {
    window.claude.use('downloads').then((d) => {
      dl = d;
      ['dA4', 'dLetter', 'dFull', 'dSvg'].forEach((id) => { $(id).hidden = !d; });
      $('dlMsg').textContent = d ? '' : 'File downloads are not available in this view. Copy SVG still works.';
    }).catch(() => { $('dlMsg').textContent = 'File downloads are not available in this view. Copy SVG still works.'; });
  } else {
    $('dlMsg').textContent = 'File downloads are not available in this view. Copy SVG still works.';
  }
}
