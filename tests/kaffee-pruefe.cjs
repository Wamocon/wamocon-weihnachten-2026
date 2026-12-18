// Prüft die Kaffee-Fragen gegen die Zählerstände der Fotos vom 18.12.2026 und zeigt die Auflösungen.
const path = require('path'), url = require('url'), fs = require('fs');
const { chromium } = require('C:/Users/Waleri Moretz/.claude/skills/gstack/node_modules/playwright-core');
const FOTO = { 'Ristretto': 20, 'Zwei Ristretti': 3, 'Espresso': 1139, 'Zwei Espressi': 2, 'Kaffee': 11476, 'Zwei Kaffee': 933, 'Cappuccino': 249, 'Latte macchiato': 772, 'Flat White': 32, 'Milchportion': 58, 'Kaffee Spezial': 2, '2 Kaffee Spezial': 0, 'Espresso doppio': 5, 'Espresso macchiato': 4, 'Heißwasser': 58, 'Heißwasser für Grüntee': 1, 'Gemahlener Kaffee': 1 };
const TOTAL_TASSEN = 15693, VORJAHR = 12472;
(async () => {
  const basis = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  const d = fs.readdirSync(basis).filter(x => /^chromium-\d+$/.test(x)).sort((a, b) => parseInt(b.split('-')[1]) - parseInt(a.split('-')[1]))[0];
  const exe = ['chrome-win64', 'chrome-win'].map(s => path.join(basis, d, s, 'chrome.exe')).find(fs.existsSync);
  const b = await chromium.launch({ executablePath: exe, headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const out = path.join(__dirname, '..', 'nachweis');
  for (const [name, vp] of [['desktop', { width: 1440, height: 900 }], ['handy', { width: 390, height: 844 }]]) {
    const p = await b.newPage({ viewport: vp }); const fehler = [];
    p.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); }); p.on('pageerror', e => fehler.push(e.message));
    await p.goto(url.pathToFileURL(path.join(__dirname, '..', 'site', 'index.html')).href);
    await p.waitForFunction(() => document.documentElement.classList.contains('bereit'));
    const Q = (bf, w) => p.evaluate(([bf, w]) => window.WAMOCON_QUIZ.befehl(bf, w).ok, [bf, w]);
    await Q('oeffnen'); await Q('neustart');
    const erg = {};
    for (const [nr, datei] of [[19, 'tassen'], [20, 'reihenfolge'], [21, 'gruentee']]) {
      let st = -1; for (let i = 0; i < 43; i++) { await Q('gehe', i); const z = await p.evaluate(() => window.WAMOCON_QUIZ.zustand()); if (z.frage && z.frage.nummer === nr) { st = i; break; } }
      const frage = await p.evaluate(() => document.querySelector('#q-main h2').innerText + ' [' + ((document.querySelector('#q-main .q-notiz') || {}).innerText || 'ohne Zusatz') + ']');
      await Q('weiter'); await p.waitForTimeout(nr === 20 ? 6200 : 4600);
      erg[datei] = await p.evaluate(() => ({
        antwort: document.querySelector('#q-main .q-antwort').innerText,
        gross: (document.querySelector('#q-num') || {}).innerText || null,
        rang: Array.from(document.querySelectorAll('.q-reihe')).map(r => r.querySelector('.nm').innerText + '=' + r.querySelector('.v').innerText),
        sorten: Array.from(document.querySelectorAll('.q-sorten li')).map(l => [l.querySelector('span').innerText, l.querySelector('b').innerText]),
        sortenSichtbar: document.querySelector('.q-sorten') ? getComputedStyle(document.querySelector('.q-sorten')).opacity : null,
        ueberlauf: document.getElementById('q-main').scrollHeight - document.getElementById('q-main').clientHeight
      })); erg[datei].frage = frage; erg[datei].station = st;
      await p.screenshot({ path: path.join(out, 'kaffee-' + name + '-' + datei + '.png') });
    }
    if (name === 'desktop') {
      const s = erg.reihenfolge.sorten; const zahl = t => parseInt(t.replace(/\./g, ''), 10);
      const abw = s.filter(([n, v]) => FOTO[n] !== zahl(v)).concat(Object.keys(FOTO).filter(n => !s.some(x => x[0] === n)).map(n => [n, 'fehlt']));
      const summe = s.reduce((a, [n, v]) => a + zahl(v), 0), doppelt = s.filter(([n]) => /^(Zwei|2 )/.test(n)).reduce((a, [n, v]) => a + zahl(v), 0);
      console.log(JSON.stringify({ sortenImQuiz: s.length, abweichungenZumFoto: abw, summeSorten: summe, plusDoppelbezuege: summe + doppelt, totalTassenFoto: TOTAL_TASSEN, tassen2026: TOTAL_TASSEN - VORJAHR, quizZeigt: erg.tassen.gross, fragen: [erg.tassen.frage, erg.reihenfolge.frage, erg.gruentee.frage], antworten: [erg.tassen.antwort, erg.gruentee.antwort], rang: erg.reihenfolge.rang, sortenSichtbar: erg.reihenfolge.sortenSichtbar, ueberlaufPx: erg.reihenfolge.ueberlauf, konsolenfehler: fehler.length }, null, 1));
    } else console.log(JSON.stringify({ handy: true, ueberlaufPx: erg.reihenfolge.ueberlauf, breite: await p.evaluate(() => document.getElementById('quiz').scrollWidth), konsolenfehler: fehler.length }));
    await Q('neustart'); await Q('schliessen'); await p.close();
  }
  await b.close();
})().catch(e => { console.error('ABBRUCH', e.message); process.exit(2); });
