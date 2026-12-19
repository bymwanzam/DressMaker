# Cutline: made-to-measure pattern studio

Cutline drafts sewing patterns from a client's own measurements. Pick a dress, skirt, kaba-style top or
men's shirt, enter the measurements in centimetres or inches, choose the style, and the studio draws the
flat sketch and every pattern piece, with darts, notches, grainlines and seam allowance. Patterns download
as full-size SVG, a single full-size PDF, or PDFs tiled for A4 or Letter.

The project also holds a technical sketch and flat pattern of a crew-neck T-shirt.

## Run it

Needs Node.js 20 or later. There are no dependencies to install.

```bash
npm start      # http://localhost:4173
npm test       # the drafting engine and the server, with Node's built-in test runner
```

Use another port with `PORT=8080 npm start` (PowerShell: `$env:PORT=8080; npm start`).

| Page | Address | Files |
|---|---|---|
| Home | `/` | `site/index.html` |
| Pattern studio | `/studio/` | `cutline/index.html`, `cutline/app.js`, `cutline/draft.js` |
| T-shirt sketch | `/sketch/` | `site/sketch.html`, `tshirt-technical-sketch.svg`, `.png` |

## Layout

```
server.js                 static server, no dependencies; serves only the files listed above
site/brand.css            the design system: colours (light and dark), type, buttons, top bar
site/theme.js             the light / dark switch, remembered in the browser
site/index.html           landing page
site/sketch.html          sketch viewer with zoom and SVG / PNG downloads
cutline/draft.js          the drafting engine: pure functions, runs in the browser and in Node
cutline/app.js            the studio UI: form, sketch, pattern sheet, PDF and SVG downloads
cutline/index.html        the studio page
test/                     node:test suites for draft.js and server.js
```

`draft.js` works in centimetres throughout. Its blocks follow the proportional methods in W. Aldrich,
*Metric Pattern Cutting* for Women's Wear and for Menswear, simplified where its comments say so.
The tests hold it to what a pattern cutter checks: finished sizes equal body plus ease, shoulder and side
seams match back to front, sleeve crowns carry 0.5 to 5 cm of ease over the armhole, and the seam
allowance sits outside the sewing line.

## Notes

- The PDF export uses jsPDF 2.5.1 from cdnjs, and the pages load Fraunces and Inter from Google Fonts,
  so those need an internet connection. Everything else runs locally.
- Saved clients and settings stay in the browser's local storage; nothing is sent anywhere.
- Make a calico test fit before cutting good fabric.
