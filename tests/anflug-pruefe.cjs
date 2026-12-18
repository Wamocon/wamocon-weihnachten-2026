/* Prüft die Szenarien aus anforderungen/anflug.feature gegen die gerenderte Seite (file://, ohne Netz).
   Aufruf: node tests/anflug-pruefe.cjs   → schreibt nachweis/anflug-bericht.json und nachweis/anflug-*.png */
const path = require('path'), fs = require('fs'), url = require('url');
const { chromium } = require('C:/Users/Waleri Moretz/.claude/skills/gstack/node_modules/playwright-core');

const ROOT = path.resolve(__dirname, '..');
const ORDNER = process.env.SEITE_ORDNER || 'site';   // Arbeitskopie prüfen: SEITE_ORDNER=site_karte-in-arbeit
const SEITE = url.pathToFileURL(path.join(ROOT, ORDNER, 'index.html')).href;
const OUT = path.join(ROOT, 'nachweis');
fs.mkdirSync(OUT, { recursive: true });

const NAMEN = ['Welt', 'Europa', 'Deutschland', 'Frankfurt am Main', 'Europa-Allee 73'];
const DATEI = ['welt', 'europa', 'deutschland', 'frankfurt-am-main', 'europa-allee-73'];
const ADRESSE = 'Europa-Allee 73 · 60486 Frankfurt am Main';
const TITEL = "WAMOCON feiert Weihnachten bei Nico's Kitchen";

function chromePfad() {
  const basis = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  const dirs = fs.readdirSync(basis).filter(d => /^chromium-\d+$/.test(d)).sort((a, b) => parseInt(b.split('-')[1]) - parseInt(a.split('-')[1]));
  for (const d of dirs) for (const sub of ['chrome-win64', 'chrome-win']) {
    const p = path.join(basis, d, sub, 'chrome.exe'); if (fs.existsSync(p)) return p;
  }
  throw new Error('kein Chromium gefunden');
}
const erg = [];
function melde(name, ok, nachweis) { erg.push({ szenario: name, erfuellt: !!ok, nachweis }); console.log((ok ? 'OK   ' : 'FEHL ') + name + ' :: ' + nachweis); }
const warte = ms => new Promise(r => setTimeout(r, ms));
const norm = s => String(s == null ? '' : s).replace(/[\u2019\u2018]/g, "'").replace(/\s+/g, ' ').trim();
const r2 = v => (typeof v === 'number' && isFinite(v)) ? Math.round(v * 100) / 100 : v;
const kurz = e => String(e && e.message ? e.message : e).split('\n')[0];
const imFenster = (r, vh) => !!r && r.w > 0 && r.h > 0 && r.y >= -0.5 && r.b <= vh + 0.5;
const kasten = r => r ? Math.round(r.y) + '–' + Math.round(r.b) + ' px' : 'fehlt';
const sichtbare = l => Object.keys(l.orte).filter(k => l.orte[k].opacity > 0.5);

/* Lage des Anflugs, so wie sie ein Gast sieht */
const lage = page => page.evaluate(() => {
  const B = window.WAMOCON_BUEHNE || {};
  const q = s => document.querySelector(s);
  const op = e => e ? parseFloat(getComputedStyle(e).opacity) : -1;
  const eff = e => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return 0; o *= parseFloat(c.opacity); } return o; };
  const re = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
  const txt = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
  const sek = q('#aperitif'), h1 = q('#aperitif h1'), z3 = q('#aperitif h1 .zeile.ziel > span'), adr = q('#adresse'), knopf = q('#aperitif [data-start]');
  const orte = {};
  document.querySelectorAll('.ort[data-ort]').forEach(e => { orte[e.dataset.ort] = { opacity: op(e), text: txt(e) }; });
  const sr = sek ? sek.getBoundingClientRect() : null;
  return {
    anflug: typeof B.anflug === 'function' ? B.anflug() : null,
    webgl: typeof B.webgl === 'function' ? B.webgl() : null,
    stufentext: txt(q('#anflugstufe')),
    orte,
    verdeckt: !!sek && sek.classList.contains('verdeckt'), amZiel: !!sek && sek.classList.contains('am-ziel'),
    titel: h1 ? h1.innerText : '', z3farbe: z3 ? getComputedStyle(z3).color : '',
    adresse: { text: txt(adr), opacity: op(adr), rect: re(adr) },
    knopf: knopf ? { rect: re(knopf), sicht: eff(knopf), text: txt(knopf) } : null,
    h1: re(h1), feld: re(q('#kartenfeld')), ring: re(q('.ort[data-ort="de"] .ring')),
    vw: window.innerWidth, vh: window.innerHeight, scrollY: window.scrollY,
    sektionOben: sr ? sr.top + window.scrollY : 0, scrollweg: sek ? sek.offsetHeight - window.innerHeight : -1,
    breite: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
  };
});
const zweiFrames = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
async function zu(page, n) {
  await page.evaluate(n => window.WAMOCON_BUEHNE.anflugZu(n), n);
  await zweiFrames(page); await warte(1200);
}

(async () => {
  const browser = await chromium.launch({ executablePath: chromePfad(), headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader'] });
  const alle = { fehler: [], netz: [] };

  async function seite(lauf, opts, query) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, opts || {}));
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') alle.fehler.push('[' + lauf + '] ' + m.text()); });
    page.on('pageerror', e => alle.fehler.push('[' + lauf + '] pageerror: ' + e.message));
    page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) alle.netz.push('[' + lauf + '] ' + r.url()); });
    await page.goto(SEITE + (query || ''));
    await page.waitForFunction(() => document.documentElement.classList.contains('bereit'), null, { timeout: 15000 });
    return { ctx, page };
  }
  async function versuch(name, fn) { try { await fn(name); } catch (e) { melde(name, false, 'Abbruch: ' + kurz(e)); } }
  async function lauf(name, opts, query, fn) {
    let s = null;
    try { s = await seite(name, opts, query); await fn(s.page); }
    catch (e) { melde('Lauf „' + name + '“ durchgeführt', false, 'Abbruch: ' + kurz(e)); }
    finally { if (s) await s.ctx.close().catch(() => {}); }
  }

  /* Pixel zählen: der Screenshot wird in einer leeren Hilfsseite auf eine Zeichenfläche gelegt (kein Netz, nur data:) */
  const hctx = await browser.newContext();
  const hilf = await hctx.newPage();
  await hilf.goto('about:blank');
  async function pixel(buf, feld, mitte, vw) {
    return hilf.evaluate(async ({ src, feld, mitte, vw }) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
      const k = c.width / vw, d = x.getImageData(0, 0, c.width, c.height).data;
      const f = feld ? { x0: feld.x * k, y0: feld.y * k, x1: feld.r * k, y1: feld.b * k } : null;
      let rotNah = 0, rotFern = 0, rotFeld = 0, hell = 0;
      for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++) {
        const i = (py * c.width + px) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
        const imFeld = !!f && px >= f.x0 && px < f.x1 && py >= f.y0 && py < f.y1;
        if (imFeld && r > 150 && g > 150 && b > 150) hell++;
        if (!(r > 170 && g < 95 && b < 95)) continue;
        if (imFeld) rotFeld++;
        if (mitte) { const dist = Math.hypot(px / k - mitte.x, py / k - mitte.y); if (dist <= 45) rotNah++; else if (dist > 70 && imFeld) rotFern++; }
      }
      return { rotNah, rotFern, rotFeld, hell, bild: c.width + ' × ' + c.height };
    }, { src: 'data:image/png;base64,' + buf.toString('base64'), feld, mitte, vw });
  }
  /* Screenshot ohne Marker und ohne Fortschrittslinie: es bleiben nur die Flocken */
  async function flockenBild(page) {
    const stil = await page.addStyleTag({ content: '.ort,.linie{visibility:hidden!important}' });
    try { await zweiFrames(page); return await page.screenshot(); }
    finally { await stil.evaluate(e => e.remove()).catch(() => {}); await zweiFrames(page).catch(() => {}); }
  }

  /* ---------- A + B: Desktop 1440 × 900 mit 3D ---------- */
  await lauf('Desktop 1440 × 900', null, '', async page => {
    await warte(3200);
    let ringMitte = null;

    await versuch('Anflug: Weltkarte mit markiertem Deutschland beim Öffnen', async name => {
      const l = await lage(page), a = l.anflug || {}, de = l.orte.de || { opacity: -1, text: '' };
      if (l.ring && l.ring.w > 0) ringMitte = { x: l.ring.x + l.ring.w / 2, y: l.ring.y + l.ring.h / 2 };
      melde(name,
        a.nummer === 1 && a.name === 'Welt' && a.fest === false && l.stufentext === 'Anflug 1 / 5 · Welt' && de.opacity > 0.5 && norm(de.text).includes('Deutschland') && l.verdeckt && !l.amZiel && l.adresse.opacity < 0.1,
        'Stufe ' + a.nummer + ' „' + a.name + '“ (fest ' + a.fest + ', WebGL ' + l.webgl + ', ' + a.rot + ' rote Flocken), Anzeige „' + l.stufentext + '“, Marker „' + de.text + '“ Deckkraft ' + r2(de.opacity) +
        ', dritte Titelzeile verdeckt ' + l.verdeckt + ' (Farbe ' + l.z3farbe + '), Adresse Deckkraft ' + r2(l.adresse.opacity) + ', Kartenfeld ' + (l.feld ? Math.round(l.feld.w) + ' × ' + Math.round(l.feld.h) + ' px' : 'fehlt'));
    });

    await versuch('Anflug: Deutschland ist als einziges Land rot (Pixelprobe)', async name => {
      const l = await lage(page);
      if (!ringMitte) throw new Error('Ring um Deutschland nicht gefunden (.ort[data-ort="de"] .ring)');
      if (!l.feld) throw new Error('Kartenfeld nicht gefunden (#kartenfeld)');
      const p = await pixel(await flockenBild(page), l.feld, ringMitte, l.vw);
      await page.screenshot({ path: path.join(OUT, 'anflug-1-welt.png') });
      melde(name, p.rotNah >= 40 && p.rotFern === 0 && p.hell > 3000,
        'Deutschland bei ' + Math.round(ringMitte.x) + ' / ' + Math.round(ringMitte.y) + ' px: ' + p.rotNah + ' rote Pixel im Umkreis von 45 px (Soll mindestens 40), ' + p.rotFern +
        ' rote Pixel im übrigen Kartenfeld jenseits von 70 px (Soll 0), ' + p.hell + ' helle Pixel im Kartenfeld (Soll über 3000), Bild ' + p.bild);
    });

    const sprung = [];
    await versuch('Anflug: Fünf Stufen lassen sich einzeln ansteuern', async name => {
      for (let n = 1; n <= 5; n++) {
        await zu(page, n);
        const l = await lage(page), a = l.anflug || {};
        sprung.push({ n, nummer: a.nummer, name: a.name, stufe: a.stufe, text: l.stufentext, orte: sichtbare(l), knopf: l.knopf, vh: l.vh, verdeckt: l.verdeckt, amZiel: l.amZiel });
        await page.screenshot({ path: path.join(OUT, 'anflug-' + n + '-' + DATEI[n - 1] + '.png') });
      }
      const ok = sprung.every(s => s.nummer === s.n && s.name === NAMEN[s.n - 1] && s.text === 'Anflug ' + s.n + ' / 5 · ' + NAMEN[s.n - 1]) && sprung[0].orte.includes('de') && sprung[4].orte.includes('ziel') && sprung[0].verdeckt && sprung[4].amZiel && !sprung[4].verdeckt;
      melde(name, ok, sprung.map(s => 'anflugZu(' + s.n + ') → „' + s.text + '“, Stufe ' + r2(s.stufe) + ', Marker [' + s.orte.join(', ') + ']' + (s.verdeckt ? ', verdeckt' : '') + (s.amZiel ? ', am Ziel' : '')).join(' | '));
    });

    await versuch('Anflug: „Mission starten“ bleibt auf Stufe 1 und Stufe 5 im Fenster', async name => {
      if (sprung.length < 5) throw new Error('Stufen wurden nicht vollständig angesteuert (' + sprung.length + ' von 5)');
      const a = sprung[0], e = sprung[4];
      const gut = s => !!s.knopf && imFenster(s.knopf.rect, s.vh) && s.knopf.sicht > 0.5 && norm(s.knopf.text).includes('Mission starten');
      melde(name, gut(a) && gut(e),
        'Stufe 1: Knopf „' + (a.knopf ? a.knopf.text : 'fehlt') + '“ bei ' + kasten(a.knopf && a.knopf.rect) + ', Deckkraft ' + r2(a.knopf ? a.knopf.sicht : -1) +
        '; Stufe 5: bei ' + kasten(e.knopf && e.knopf.rect) + ', Deckkraft ' + r2(e.knopf ? e.knopf.sicht : -1) + '; Fensterhöhe ' + a.vh + ' px');
    });

    await versuch("Anflug: Langsames Scrollen führt in fünf Stufen zu Nico's Kitchen", async name => {
      await page.evaluate(() => window.scrollTo(0, 0)); await warte(900);
      const l0 = await lage(page);
      if (!(l0.scrollweg > 0)) throw new Error('kein Scrollweg im Titelbild (' + l0.scrollweg + ' px)');
      const folge = []; let letzte = -1, fallend = 0, ende = null;
      for (let i = 0; i <= 40; i++) {
        await page.evaluate(y => window.scrollTo(0, y), l0.sektionOben + l0.scrollweg * i / 40);
        await warte(120);
        const a = await page.evaluate(() => window.WAMOCON_BUEHNE.anflug());
        if (folge[folge.length - 1] !== a.name) folge.push(a.name);
        if (a.stufe < letzte - 1e-6) fallend++;
        letzte = a.stufe; ende = a;
      }
      melde(name, JSON.stringify(folge) === JSON.stringify(NAMEN) && fallend === 0,
        'Scrollweg ' + Math.round(l0.scrollweg) + ' px (' + r2(l0.scrollweg / l0.vh) + ' Fensterhöhen) in 41 Positionen; Folge der Stufen: ' + folge.join(' → ') + '; Stufenwert fiel ' + fallend + '-mal; am Ende Stufe ' + r2(ende.stufe) + ', Fortschritt ' + r2(ende.fortschritt));
    });

    await versuch('Anflug: Am Ziel stehen Stecknadel, Adresse und vollständiger Titel', async name => {
      const v = await lage(page);
      await page.evaluate(y => window.scrollTo(0, y), v.sektionOben + v.scrollweg); await zweiFrames(page); await warte(1300);
      const l = await lage(page), a = l.anflug || {}, ziel = l.orte.ziel || { opacity: -1, text: '' };
      if (!l.feld) throw new Error('Kartenfeld nicht gefunden (#kartenfeld)');
      const p = await pixel(await flockenBild(page), l.feld, null, l.vw);
      await page.screenshot({ path: path.join(OUT, 'anflug-ziel-gescrollt.png') });
      melde(name,
        a.nummer === 5 && ziel.opacity > 0.5 && norm(ziel.text).includes(ADRESSE) && norm(ziel.text).includes("Nico's Kitchen") && l.adresse.opacity > 0.9 && norm(l.adresse.text).includes(ADRESSE) && l.amZiel && !l.verdeckt && norm(l.titel) === TITEL && p.rotFeld > 200,
        'Stufe ' + a.nummer + ' „' + a.name + '“; Marker „' + ziel.text + '“ Deckkraft ' + r2(ziel.opacity) + '; Adresszeile „' + l.adresse.text + '“ Deckkraft ' + r2(l.adresse.opacity) + '; am Ziel ' + l.amZiel + ', verdeckt ' + l.verdeckt +
        '; Titel „' + norm(l.titel) + '“; ' + p.rotFeld + ' rote Pixel im Kartenfeld (Stecknadel, Soll über 200)');
    });

    await versuch('Anflug: Zurück am Seitenanfang ist das Ziel wieder verdeckt', async name => {
      await page.evaluate(() => window.scrollTo(0, 0)); await zweiFrames(page); await warte(1300);
      const l = await lage(page), a = l.anflug || {};
      melde(name, l.verdeckt && !l.amZiel && a.nummer === 1 && l.adresse.opacity < 0.1,
        'nach dem Zurückscrollen: Stufe ' + a.nummer + ' „' + a.name + '“, verdeckt ' + l.verdeckt + ', am Ziel ' + l.amZiel + ', Adresse Deckkraft ' + r2(l.adresse.opacity));
    });

    await versuch('Technik: Quiz öffnet weiterhin', async name => {
      const auf = await page.evaluate(() => { const a = window.WAMOCON_QUIZ.befehl('oeffnen'); return { ok: a.ok, offen: window.WAMOCON_QUIZ.zustand().offen }; });
      await warte(300);
      const zu2 = await page.evaluate(() => { const a = window.WAMOCON_QUIZ.befehl('schliessen'); return { ok: a.ok, offen: window.WAMOCON_QUIZ.zustand().offen }; });
      melde(name, auf.ok && auf.offen === true && zu2.ok && !zu2.offen, 'befehl("oeffnen") → ok ' + auf.ok + ', offen ' + auf.offen + '; befehl("schliessen") → ok ' + zu2.ok + ', offen ' + zu2.offen);
    });
  });

  /* ---------- C: ohne 3D und mit reduzierter Bewegung ---------- */
  async function festPruefung(page, name, datei, ruhig) {
    await warte(900);
    await versuch(name, async () => {
      await page.evaluate(() => window.scrollTo(0, 0)); await warte(600);
      const l = await lage(page), a = l.anflug || {};
      let gleich = null, anim = null;
      if (ruhig) {
        const b1 = await page.screenshot(); await warte(900); const b2 = await page.screenshot();
        gleich = Buffer.compare(b1, b2) === 0; anim = await page.evaluate(() => document.getAnimations().length);
        fs.writeFileSync(path.join(OUT, datei), b2);
      } else { await page.screenshot({ path: path.join(OUT, datei) }); }
      const ok = a.fest === true && a.nummer === 5 && norm(l.titel) === TITEL && !l.verdeckt && l.adresse.opacity > 0.9 && norm(l.adresse.text).includes(ADRESSE) && imFenster(l.adresse.rect, l.vh) &&
        l.scrollweg <= 0.35 * l.vh + 0.5 && (!ruhig || (gleich === true && anim === 0));
      melde(name, ok,
        'fest ' + a.fest + ', Stufe ' + a.nummer + ' „' + a.name + '“; Titel „' + norm(l.titel) + '“, verdeckt ' + l.verdeckt + '; Adresse „' + l.adresse.text + '“ Deckkraft ' + r2(l.adresse.opacity) + ' bei ' + kasten(l.adresse.rect) +
        ' (Fensterhöhe ' + l.vh + ' px); Scrollweg im Titelbild ' + Math.round(l.scrollweg) + ' px = ' + r2(l.scrollweg / l.vh) + ' Fensterhöhen (Soll höchstens 0,35)' +
        (ruhig ? '; zwei Aufnahmen im Abstand von 0,9 s sind ' + (gleich ? 'identisch' : 'verschieden') + ', laufende Animationen: ' + anim : ''));
    });
  }
  await lauf('ohne 3D', null, '?ohne3d=1', page => festPruefung(page, 'Anflug: Ohne 3D-Grafik bleibt das Ziel lesbar', 'anflug-ohne-3d.png', false));
  await lauf('reduzierte Bewegung', { reducedMotion: 'reduce' }, '', page => festPruefung(page, 'Anflug: Mit reduzierter Bewegung bleibt das Ziel lesbar', 'anflug-ruhig.png', true));

  /* ---------- D: Handy 390 × 844 ---------- */
  await lauf('Handy 390 × 844', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, '', async page => {
    await warte(3000);
    await versuch('Anflug: Anzeige auf dem Handy mit 390 Pixel Breite', async name => {
      const reihen = [];
      for (let n = 1; n <= 5; n++) {
        await zu(page, n);
        const l = await lage(page), a = l.anflug || {};
        reihen.push({ n, nummer: a.nummer, breite: l.breite, feld: l.feld ? l.feld.h : 0, h1: l.h1, knopf: l.knopf, vh: l.vh, titel: norm(l.titel), verdeckt: l.verdeckt });
        if (n === 1 || n === 5) await page.screenshot({ path: path.join(OUT, 'anflug-handy-' + n + '.png') });
      }
      const maxB = Math.max(...reihen.map(r => r.breite)), minFeld = Math.min(...reihen.map(r => r.feld)), e = reihen[4];
      const ok = maxB <= 390 && minFeld >= 150 && e.nummer === 5 && !e.verdeckt && e.titel === TITEL && imFenster(e.h1, e.vh) && !!e.knopf && imFenster(e.knopf.rect, e.vh) && e.knopf.sicht > 0.5 && reihen.every(r => r.nummer === r.n);
      melde(name, ok,
        'größte Seitenbreite ' + maxB + ' px über fünf Stufen (Soll höchstens 390); Kartenfeld mindestens ' + Math.round(minFeld) + ' px hoch (Soll mindestens 150); Stufe 5: Titel „' + e.titel + '“ bei ' + kasten(e.h1) +
        ', Knopf „' + (e.knopf ? e.knopf.text : 'fehlt') + '“ bei ' + kasten(e.knopf && e.knopf.rect) + ', Deckkraft ' + r2(e.knopf ? e.knopf.sicht : -1) + ', Fensterhöhe ' + e.vh + ' px; Stufen erreicht: ' + reihen.map(r => r.nummer).join(', '));
    });
  });

  /* ---------- E: Technik über alle Läufe ---------- */
  melde('Technik: Konsole ohne Fehler und keine Anfrage ins Internet (alle Läufe)', alle.fehler.length === 0 && alle.netz.length === 0,
    alle.fehler.length + ' Konsolenfehler' + (alle.fehler.length ? ': ' + alle.fehler.slice(0, 6).join(' | ') : '') + ', ' + alle.netz.length + ' Anfragen ins Internet' + (alle.netz.length ? ': ' + alle.netz.slice(0, 6).join(' | ') : ''));

  await hctx.close().catch(() => {});
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'anflug-bericht.json'), JSON.stringify({ zeit: new Date().toISOString(), seite: SEITE, ergebnisse: erg }, null, 2));
  const fehl = erg.filter(e => !e.erfuellt).length;
  console.log('\n' + (erg.length - fehl) + ' von ' + erg.length + ' erfüllt');
  process.exit(fehl ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(2); });
