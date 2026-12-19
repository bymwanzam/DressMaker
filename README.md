# Ayinke Fashion

Ayinke Fashion's pattern studio drafts sewing patterns from a client's own measurements. Pick a dress, skirt, kaba-style top or
men's shirt, enter the measurements in centimetres or inches, choose the style, and the studio draws the
flat sketch and every pattern piece, with darts, notches, grainlines and seam allowance. Patterns download
as full-size SVG, a single full-size PDF, or PDFs tiled for A4 or Letter.

The T-shirt designer builds a tee from options on the left (silhouette, neckline, sleeve, pocket,
colour and fabric) and redraws its technical sketch, front and back, and its flat pattern as you choose.
The design downloads as SVG or PNG.

Ankara (wax-print cotton) is a fabric in both tools. It is woven and does not stretch, so the T-shirt designer gives it
bias binding instead of rib, hemmed sleeves, more room in the body, and a back-neck keyhole with a button loop
on crew and scoop necks, which would not go over the head otherwise. The studio draws garments in an Ankara print
and states the estimate against the standard 6-yard piece.

## Run it

Needs Node.js 20 or later. Install the one dependency, the Anthropic SDK used by "From a photo", with `npm install`.

```bash
npm install
npm start      # http://localhost:4173
npm test       # the drafting engine, the T-shirt designer and the server, with Node's built-in test runner
```

Use another port with `PORT=8080 npm start` (PowerShell: `$env:PORT=8080; npm start`).

| Page | Address | Files |
|---|---|---|
| Home | `/` | `site/index.html` |
| Pattern studio | `/studio/` | `cutline/index.html`, `cutline/app.js`, `cutline/draft.js` |
| T-shirt designer | `/sketch/` | `site/sketch.html`, `site/tee.js` |
| From a photo | `/photo/` | `site/photo.html`, `lib/vision.js` (POST `/api/analyse`) |

## Layout

```
server.js                 static server, no dependencies; serves only the files listed above
site/brand.css            the design system: colours (light and dark), type, buttons, top bar
site/theme.js             the light / dark switch, remembered in the browser
site/index.html           landing page
site/sketch.html          the T-shirt designer page: option rail, sketch, pattern, downloads
site/tee.js               draws the T-shirt sketch and pattern from the options; runs in the browser and in Node
cutline/draft.js          the drafting engine: pure functions, runs in the browser and in Node
cutline/app.js            the studio UI: form, sketch, pattern sheet, PDF and SVG downloads
cutline/index.html        the studio page
lib/vision.js             reads a picture with Claude and maps it onto the studio's own options
site/photo.html           upload a garment, drawing or fabric; check the reading; hand it to the studio
test/                     node:test suites for draft.js, tee.js and server.js
```

`draft.js` works in centimetres throughout. Its blocks follow the proportional methods in W. Aldrich,
*Metric Pattern Cutting* for Women's Wear and for Menswear, simplified where its comments say so.
The tests hold it to what a pattern cutter checks: finished sizes equal body plus ease, shoulder and side
seams match back to front, sleeve crowns carry 0.5 to 5 cm of ease over the armhole, and the seam
allowance sits outside the sewing line.

## From a photo

Upload a photo of a sewn garment, a drawing, or a piece of fabric at `/photo/`.

- **Read the style with Claude** sends the picture (shrunk to 1568 px) from this server to the Claude API
  (`claude-opus-5-5`, structured JSON output). Claude only chooses among the studio's own options
  (garment, neckline, sleeve, skirt shape and length, peplum, fit, T-shirt silhouette and pocket, fabric,
  colours) and lists what the studio cannot reproduce. The drafting stays in `draft.js` and `tee.js`.
  Server-side refusal fallbacks are on (`fallbacks: "default"`): if the model declines, the API retries on
  a fallback model in the same call.
- **Use it as fabric only** never leaves the browser: it cuts a swatch from the picture (move the square over
  flat fabric) and finds its main colours.
- Either way you check every choice before **Draft the pattern** opens the studio (measurements kept) or
  the T-shirt designer, with the sketch dressed in the fabric from the picture.

The server needs Claude API credentials for the reading step: sign in with `ant auth login` (Anthropic's
CLI), or set `ANTHROPIC_API_KEY`, then restart `npm start`. Without them the page says so, and the
fabric-only path still works. API calls are billed to that Claude Console account.

## Notes

- The PDF export uses jsPDF 2.5.1 from cdnjs, and the pages load Fraunces and Inter from Google Fonts,
  so those need an internet connection. Everything else runs locally.
- The original reference drawing is kept as `tshirt-technical-sketch.svg` and `.png`; the landing page uses it.
- Some internal names still say "cutline" (the `cutline/` folder, `window.Cutline`, browser-storage keys), so
  clients saved before the rename are kept.
- Saved clients and settings stay in the browser's local storage; nothing is sent anywhere.
- Make a calico test fit before cutting good fabric.
