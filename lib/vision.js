// Reads a photo or drawing of a garment (or a piece of fabric) with Claude and turns what it sees into
// the options the pattern studio and the T-shirt designer can draft. The drafting itself stays in
// cutline/draft.js and site/tee.js: Claude only chooses among their options, it never draws a pattern.
'use strict';

const MODEL = 'claude-opus-5-5';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // the Messages API limit for one image
const MEDIA = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const E = (...v) => ({ type: 'string', enum: v });
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['kind', 'garment', 'neckline', 'sleeve', 'skirt_shape', 'skirt_length', 'peplum', 'fit',
    'tshirt_silhouette', 'tshirt_pocket', 'shirt_pocket', 'shirt_back_pleat', 'flare', 'hip_drape', 'headwrap',
    'skirt_gathering', 'hem_border', 'trouser_zip', 'fabric', 'colours',
    'description', 'not_supported', 'confidence'],
  properties: {
    kind: E('garment', 'sketch', 'fabric', 'other'),
    garment: E('dress', 'skirt', 'top', 'shirt', 'mermaid', 'offshoulder', 'wshirt', 'trousers', 'tshirt', 'none'),
    neckline: E('round', 'scoop', 'v', 'boat', 'none'),
    sleeve: E('none', 'cap', 'short', 'elbow', 'threequarter', 'long'),
    skirt_shape: E('straight', 'pencil', 'aline', 'none'),
    skirt_length: E('mini', 'knee', 'midi', 'maxi', 'none'),
    peplum: E('full', 'half', 'none'),
    fit: E('close', 'regular', 'relaxed'),
    tshirt_silhouette: E('regular', 'slim', 'oversized', 'cropped', 'none'),
    tshirt_pocket: E('none', 'patch', 'flap'),
    shirt_pocket: E('yes', 'no', 'unknown'),
    shirt_back_pleat: E('yes', 'no', 'unknown'),
    flare: E('slight', 'full', 'none'),
    hip_drape: E('left', 'right', 'none'),
    headwrap: E('yes', 'no', 'unknown'),
    skirt_gathering: E('gathered', 'pleated', 'none'),
    hem_border: E('yes', 'no', 'unknown'),
    trouser_zip: E('back', 'side', 'unknown'),
    fabric: E('ankara', 'knit', 'plain_woven', 'stripe', 'print', 'lace', 'other'),
    colours: { type: 'array', items: { type: 'string' } },
    description: { type: 'string' },
    not_supported: { type: 'string' },
    confidence: E('high', 'medium', 'low'),
  },
};

const SYSTEM = `You help a tailor in a made-to-measure pattern studio. The user uploads one picture: a photo of a sewn garment, a drawing or fashion sketch of one, or a photo of a piece of fabric.

Report what the picture shows by choosing, for every field, the closest of the allowed values. The studio can draft only these garments:
- dress: fitted bodice joined at the waist to a skirt (straight, pencil or A-line); neckline round, scoop, V or boat; sleeveless or a set-in sleeve (short, elbow, three-quarter or long).
- skirt: waistband skirt, straight, pencil or A-line.
- top: a fitted "kaba-style" blouse with the same necklines and sleeves as the dress, with a full-circle, half-circle or no peplum.
- shirt: a men's collared shirt with a buttoned front, yoke and cuffs; optional chest pocket and back box pleat.
- mermaid: a fitted mermaid dress, close to the knee and flaring to the floor (flare slight, full or none), with a lace yoke neckline round-high or boat; sleeveless or a sleeve as the dress; an optional drape on the left or right hip; often worn with a matching headwrap.
- offshoulder: an off-shoulder maxi dress, a fitted bodice with a band round the arms and a gathered or pleated floor-length skirt, short or elbow puff sleeves, an optional contrast hem border.
- wshirt: a women's fitted shirt with a collar and buttoned front, elbow or short sleeves with a turned-up cuff, optional flap chest pockets (report them in shirt_pocket).
- trousers: wide-leg trousers, floor length, zip at centre back or left side.
- tshirt: a T-shirt (knit, or Ankara with a bias-bound neck): silhouette regular, slim, oversized or cropped; neckline round (crew), scoop, V or boat; sleeve none, cap, short, elbow or long; pocket none, patch or flap.

Rules:
- kind is "fabric" when the picture is mainly cloth rather than a garment; then set garment to "none" and the style fields to their "none" or "regular" values.
- kind is "other" when there is no garment or fabric to read; set garment to "none".
- For a garment that is none of the nine, pick the nearest one the studio can draft and list everything it cannot reproduce (ruffles, collars on a dress, wrap fronts, slits, layering and so on) in not_supported. Leave not_supported empty when nothing is lost.
- Fields that do not apply to the chosen garment get "none", "regular" or "unknown".
- flare, hip_drape, headwrap are for mermaid; skirt_gathering and hem_border for offshoulder; trouser_zip for trousers.
- skirt_length is where the hem falls on the wearer: mini (above the knee), knee, midi (mid-calf), maxi (ankle).
- fabric is "ankara" for African wax-print cotton with bold motifs; "knit" for jersey, rib or other stretch knits.
- colours: up to three main colours of the fabric as #rrggbb hex, the ground colour first.
- description: one plain sentence saying what you see, written for the tailor.
- confidence: how sure you are of the style reading; "low" when the picture is blurry, cropped, hidden by the pose or ambiguous.`;

/** Checks an uploaded data URL and returns { mediaType, data } or throws an Error with .status. */
function parseImage(dataUrl) {
  const fail = (status, message) => Object.assign(new Error(message), { status });
  if (typeof dataUrl !== 'string') throw fail(400, 'Send the picture as a data URL in "image".');
  const m = /^data:(image\/[a-z+]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw fail(400, 'The picture must be a base64 data URL.');
  if (!MEDIA.includes(m[1])) throw fail(415, 'Use a JPEG, PNG, WebP or GIF picture.');
  const bytes = Math.floor(m[2].length * 3 / 4);
  if (bytes > MAX_IMAGE_BYTES) throw fail(413, 'The picture is larger than 5 MB.');
  return { mediaType: m[1], data: m[2] };
}

const HEX = /^#[0-9a-f]{6}$/i;
const pick = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback);

/** Turns Claude's reading into the studio's and the T-shirt designer's own settings. */
function toDesign(r) {
  r = r || {};
  const colours = (Array.isArray(r.colours) ? r.colours : []).filter((c) => HEX.test(c)).map((c) => c.toLowerCase()).slice(0, 3);
  const colour = colours[0] || null;
  const fit = pick(r.fit, ['close', 'regular', 'relaxed'], 'regular');
  const neck = pick(r.neckline, ['round', 'scoop', 'v', 'boat'], 'round');
  const sleeve = r.sleeve === 'cap' ? 'short' : pick(r.sleeve, ['none', 'short', 'elbow', 'threequarter', 'long'], 'short');
  const look = { ankara: 'ankara', stripe: 'stripe', print: 'print', lace: 'print' }[r.fabric] || 'solid';
  const garment = pick(r.garment, ['dress', 'skirt', 'top', 'shirt', 'mermaid', 'offshoulder', 'wshirt', 'trousers', 'tshirt'], null);
  const out = {
    kind: pick(r.kind, ['garment', 'sketch', 'fabric', 'other'], 'other'),
    garment, colours, look,
    fabric: pick(r.fabric, ['ankara', 'knit', 'plain_woven', 'stripe', 'print', 'lace', 'other'], 'other'),
    description: String(r.description || '').slice(0, 600),
    notSupported: String(r.not_supported || '').slice(0, 600),
    confidence: pick(r.confidence, ['high', 'medium', 'low'], 'low'),
    studio: null, tee: null,
  };
  if (garment === 'tshirt') {
    out.tee = {
      silhouette: pick(r.tshirt_silhouette, ['regular', 'slim', 'oversized', 'cropped'], 'regular'),
      neckline: neck === 'round' ? 'crew' : neck,
      sleeve: r.sleeve === 'threequarter' ? 'elbow' : pick(r.sleeve, ['none', 'cap', 'short', 'elbow', 'long'], 'short'),
      pocket: pick(r.tshirt_pocket, ['none', 'patch', 'flap'], 'none'),
      fabric: r.fabric === 'ankara' ? 'ankara' : r.fabric === 'knit' ? 'ribana' : 'jersey',
    };
    if (colour) out.tee.color = colour;
  } else if (garment) {
    const LEN = { dress: { mini: 45, knee: 60, midi: 75, maxi: 100 }, skirt: { mini: 45, knee: 60, midi: 75, maxi: 95 } };
    const style = {
      dress: () => ({ neckline: neck, sleeve, style: pick(r.skirt_shape, ['straight', 'pencil', 'aline'], 'straight'), fit, length: LEN.dress[r.skirt_length] || 60 }),
      skirt: () => ({ style: pick(r.skirt_shape, ['straight', 'pencil', 'aline'], 'aline'), fit, length: LEN.skirt[r.skirt_length] || 65 }),
      top: () => ({ neckline: neck, sleeve, peplum: pick(r.peplum, ['full', 'half', 'none'], 'none'), fit, peplumDepth: 18 }),
      shirt: () => ({ fit: fit === 'close' ? 'slim' : fit, pleat: r.shirt_back_pleat === 'no' ? 'no' : 'yes', pocket: r.shirt_pocket === 'no' ? 'no' : 'yes' }),
      // Lengths these four take from the body (flare start, border depth, hem) stay the studio's own.
      mermaid: () => ({ neckline: neck === 'boat' ? 'boat' : 'round', sleeve, flare: pick(r.flare, ['slight', 'full', 'none'], 'slight'),
        drape: pick(r.hip_drape, ['left', 'right', 'none'], 'none'), headwrap: r.headwrap === 'yes' ? 'yes' : 'no', fit }),
      offshoulder: () => ({ skirt: r.skirt_gathering === 'pleated' ? 'pleated' : 'gathered', sleeveLen: ['elbow', 'threequarter', 'long'].includes(r.sleeve) ? 'elbow' : 'short',
        border: r.hem_border === 'yes' ? 'yes' : 'no', fit }),
      wshirt: () => ({ sleeve: ['elbow', 'threequarter', 'long'].includes(r.sleeve) ? 'elbow' : 'short', pockets: r.shirt_pocket === 'yes' ? 'yes' : 'no', fit }),
      trousers: () => ({ closure: r.trouser_zip === 'side' ? 'side' : 'back', fit }),
    }[garment]();
    out.studio = { garment, style, print: look };
    if (colour) out.studio.colour = colour;
  }
  return out;
}

let client = null;
function getClient() {
  if (!client) {
    const mod = require('@anthropic-ai/sdk');
    const Anthropic = mod.default || mod.Anthropic || mod;
    client = new Anthropic(); // credentials from ANTHROPIC_API_KEY or an `ant auth login` profile
  }
  return client;
}

/** Sends the picture to Claude and returns toDesign() of its reading. Throws Errors with .status. */
async function analyse(dataUrl) {
  const img = parseImage(dataUrl);
  let res;
  try {
    const mod = require('@anthropic-ai/sdk');
    const Anthropic = mod.default || mod.Anthropic || mod;
    try {
      res = await getClient().beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default', // if the model declines, the API retries on a fallback model in the same call
        system: SYSTEM,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: img.mediaType, data: img.data } },
          { type: 'text', text: 'Read this picture for the pattern studio.' },
        ] }],
      });
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) throw Object.assign(new Error('The server is not signed in to the Claude API. Run "ant auth login" or set ANTHROPIC_API_KEY, then restart it.'), { status: 503 });
      if (e instanceof Anthropic.RateLimitError) throw Object.assign(new Error('Too many pictures at once. Try again in a minute.'), { status: 429 });
      if (e instanceof Anthropic.BadRequestError) throw Object.assign(new Error('Claude could not read this picture: ' + e.message), { status: 422 });
      if (e instanceof Anthropic.APIError && e.status) throw Object.assign(new Error('The Claude API answered with an error (' + e.status + ').'), { status: 502 });
      throw e;
    }
  } catch (e) {
    if (e.status) throw e;
    if (/credential|api key|apiKey|authentication/i.test(String(e && e.message))) throw Object.assign(new Error('The server is not signed in to the Claude API. Run "ant auth login" or set ANTHROPIC_API_KEY, then restart it.'), { status: 503 });
    throw Object.assign(new Error('Could not reach the Claude API: ' + (e && e.message)), { status: 502 });
  }
  if (res.stop_reason === 'refusal') throw Object.assign(new Error('Claude declined to read this picture. Try another photo of the garment.'), { status: 422 });
  if (res.stop_reason === 'max_tokens') throw Object.assign(new Error('The reading was cut short. Try again.'), { status: 502 });
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  let raw;
  try { raw = JSON.parse(text); } catch { throw Object.assign(new Error('The reading came back in an unexpected form. Try again.'), { status: 502 }); }
  return toDesign(raw);
}

module.exports = { analyse, parseImage, toDesign, SCHEMA, SYSTEM, MODEL };
