/* Baut site/js/karte-daten.js aus dem npm-Paket world-atlas (Natural Earth, gemeinfrei).
   Aufruf: node werkzeug/karte-bauen.cjs
   Ergebnis: Landflächen der Welt (1:110 Mio.), Deutschland (1:110 Mio. und 1:50 Mio.) und die
   Nachbarschaft Deutschlands (1:50 Mio.) als Ringe in Hundertstel Grad. Die Seite lädt nur diese Datei. */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const lade = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', 'world-atlas', n), 'utf8'));

function boegen(t) {
  const s = t.transform.scale, tr = t.transform.translate;
  return t.arcs.map(a => { let x = 0, y = 0; return a.map(p => { x += p[0]; y += p[1]; return [x * s[0] + tr[0], y * s[1] + tr[1]]; }); });
}
function ringe(geom, A) {
  const polys = geom.type === 'Polygon' ? [geom.arcs] : geom.type === 'MultiPolygon' ? geom.arcs : [];
  const out = [];
  for (const poly of polys) for (const ring of poly) {
    const pts = [];
    for (const idx of ring) {
      const a = idx < 0 ? A[~idx].slice().reverse() : A[idx];
      for (let i = pts.length ? 1 : 0; i < a.length; i++) pts.push(a[i]);
    }
    /* Ringe, die über den 180. Längengrad laufen (Tschukotka, Fidschi), durchgehend machen:
       sonst zieht die Fläche als waagerechter Streifen quer über die ganze Karte */
    let versatz = 0;
    for (let i = 1; i < pts.length; i++) {
      const roh = pts[i][0], d = roh - (pts[i - 1][0] - versatz);
      if (d > 180) versatz -= 360; else if (d < -180) versatz += 360;
      pts[i] = [roh + versatz, pts[i][1]];
    }
    out.push(pts);
  }
  return out;
}
function bbox(r) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of r) { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[1] < b) b = p[1]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; }
/* Ring auf Hundertstel Grad runden, optional auf einen Kasten klemmen, doppelte Punkte entfernen */
function pack(r, schritt, kasten) {
  const out = []; let lx = null, ly = null;
  for (const p of r) {
    let lon = p[0], lat = p[1];
    if (kasten) { lon = Math.min(kasten[2], Math.max(kasten[0], lon)); lat = Math.min(kasten[3], Math.max(kasten[1], lat)); }
    const x = Math.round(lon / schritt) * Math.round(schritt * 100), y = Math.round(lat / schritt) * Math.round(schritt * 100);
    if (x === lx && y === ly) continue;
    out.push(x, y); lx = x; ly = y;
  }
  return out.length >= 6 ? out : null;
}

const w110 = lade('countries-110m.json'), A110 = boegen(w110);
const w50 = lade('countries-50m.json'), A50 = boegen(w50);
const DE = '276';

const land = [];
for (const g of w110.objects.land.geometries) for (const r of ringe(g, A110)) { const p = pack(r, 0.05); if (p) land.push(p); }
const de110 = [];
for (const g of w110.objects.countries.geometries) if (String(g.id) === DE) for (const r of ringe(g, A110)) { const p = pack(r, 0.05); if (p) de110.push(p); }

const SICHT = [-8, 40, 29, 61];     // was der Deutschland-Ausschnitt höchstens zeigt
const KASTEN = [-12, 38, 33, 63];   // darauf werden lange Ringe geklemmt
const de50 = [], nah = [];
for (const g of w50.objects.countries.geometries) {
  const istDe = String(g.id) === DE;
  for (const r of ringe(g, A50)) {
    const b = bbox(r);
    if (b[2] < SICHT[0] || b[0] > SICHT[2] || b[3] < SICHT[1] || b[1] > SICHT[3]) continue;
    if (Math.hypot(b[2] - b[0], b[3] - b[1]) < 0.12) continue;
    const p = pack(r, istDe ? 0.01 : 0.02, istDe ? null : KASTEN);
    if (p) (istDe ? de50 : nah).push(p);
  }
}

const daten = { quelle: 'Natural Earth über world-atlas 2.0.2', teiler: 100, land, de110, de50, nah };
const js = '/* Erzeugt von werkzeug/karte-bauen.cjs aus world-atlas 2.0.2 (Natural Earth, gemeinfrei). Nicht von Hand ändern. */\nwindow.WAMOCON_KARTE=' + JSON.stringify(daten) + ';\n';
const ziel = path.join(ROOT, 'site', 'js', 'karte-daten.js');
fs.writeFileSync(ziel, js);
const zahl = l => l.reduce((s, r) => s + r.length / 2, 0);
console.log('geschrieben:', ziel, '·', Buffer.byteLength(js), 'Bytes');
console.log('Ringe/Punkte  land', land.length, zahl(land), '· de110', de110.length, zahl(de110), '· de50', de50.length, zahl(de50), '· nah', nah.length, zahl(nah));
const b = bbox(de50.flatMap(r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 100, r[i + 1] / 100]); return o; }));
console.log('Deutschland (1:50 Mio.) reicht von', b[0], '/', b[1], 'bis', b[2], '/', b[3]);
