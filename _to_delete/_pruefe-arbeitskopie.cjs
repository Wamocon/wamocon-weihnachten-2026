/* Prüft die Gherkin-Szenarien aus anforderungen/ gegen die gerenderte Seite (file://, ohne Netz).
   Aufruf: node tests/pruefe.cjs   → schreibt nachweis/bericht.json und Screenshots nach nachweis/ */
const path = require('path'), fs = require('fs'), url = require('url');
const { chromium } = require('C:/Users/Waleri Moretz/.claude/skills/gstack/node_modules/playwright-core');

const ROOT = path.resolve(__dirname, '..');
const SEITE = url.pathToFileURL(path.join(ROOT, 'site_karte-in-arbeit', 'index.html')).href;
const OUT = path.join(ROOT, 'nachweis', 'karte');
fs.mkdirSync(OUT, { recursive: true });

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

(async () => {
  const browser = await chromium.launch({ executablePath: chromePfad(), headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader'] });

  async function seite(opts, query) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, opts || {}));
    const page = await ctx.newPage();
    const log = { fehler: [], netz: [] };
    page.on('console', m => { if (m.type() === 'error') log.fehler.push(m.text()); });
    page.on('pageerror', e => log.fehler.push('pageerror: ' + e.message));
    page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) log.netz.push(r.url()); });
    await page.goto(SEITE + (query || ''));
    await page.waitForFunction(() => document.documentElement.classList.contains('bereit'), null, { timeout: 15000 });
    return { ctx, page, log };
  }
  const Z = page => page.evaluate(() => window.WAMOCON_QUIZ.zustand());
  const B = (page, b, w) => page.evaluate(([b, w]) => { const a = window.WAMOCON_QUIZ.befehl(b, w); return { ok: a.ok, fehler: a.fehler || null }; }, [b, w]);

  /* ---------- Desktop, normale Bewegung ---------- */
  {
    const { ctx, page, log } = await seite();
    await warte(3200);
    const robots = await page.evaluate(() => (document.querySelector('meta[name=robots]') || {}).content || '');
    melde('Seite: Suchmaschinen nehmen die Seite nicht auf', /noindex/.test(robots) && /nofollow/.test(robots), 'meta robots = "' + robots + '"');

    const info = await page.evaluate(() => ({
      titel: document.title, h1: document.querySelector('h1').innerText.replace(/\s+/g, ' '),
      gaenge: Array.from(document.querySelectorAll('.gang')).map(g => ({ id: g.id, zeichen: g.innerText.trim().length })),
      webgl: window.WAMOCON_BUEHNE.webgl(), flocken: window.WAMOCON_BUEHNE.flocken,
      schrift: document.fonts.check('400 20px Questrial') && document.fonts.check('400 20px Carlito') && document.fonts.check('400 13px "IBM Plex Mono"'),
      video: !!document.querySelector('#vorspeise video'), quiz: !!window.WAMOCON_QUIZ, regeln: document.querySelectorAll('#regeln li').length, planeten: document.querySelectorAll('#planeten .planet').length
    }));
    await page.screenshot({ path: path.join(OUT, 'desktop-1-aperitif.png') });
    const ziele = ['menue', 'vorspeise', 'hauptgang', 'dessert'];
    for (let i = 0; i < ziele.length; i++) {
      await page.evaluate(id => { const el = document.getElementById(id); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40); }, ziele[i]);
      await warte(1500);
      await page.screenshot({ path: path.join(OUT, 'desktop-' + (i + 2) + '-' + ziele[i] + '.png') });
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await warte(1200);
    await page.screenshot({ path: path.join(OUT, 'desktop-6-schluss.png') });
    melde('Seite: Vollständige Anzeige ohne Netzverbindung', info.gaenge.length === 5 && info.gaenge.every(g => g.zeichen > 40) && info.video && info.quiz && log.netz.length === 0,
      'Titel "' + info.titel + '", H1 "' + info.h1 + '", 5 Kapitel ' + JSON.stringify(info.gaenge) + ', Video-Element ' + info.video + ', Quiz ' + info.quiz + ', Regeln ' + info.regeln + ', Planeten ' + info.planeten + ', Anfragen ins Internet: ' + log.netz.length + ', lokale Schriften geladen: ' + info.schrift + ', WebGL-Schnee: ' + info.webgl + ' (' + info.flocken + ' Flocken)');
    melde('Technik: Konsole ohne Fehler (Desktop)', log.fehler.length === 0, log.fehler.length ? log.fehler.join(' | ') : '0 Fehler');

    /* Quiz mit Countdown (normale Bewegung) */
    await page.evaluate(() => window.scrollTo(0, 0));
    await B(page, 'oeffnen'); await B(page, 'crew', ['Anna', 'Ben', 'Cem']); await warte(300);
    await page.screenshot({ path: path.join(OUT, 'quiz-1-start.png') });
    await B(page, 'weiter'); await warte(300); await page.screenshot({ path: path.join(OUT, 'quiz-2-regeln.png') });
    await B(page, 'weiter'); await warte(900); await page.screenshot({ path: path.join(OUT, 'quiz-3-planet.png') });
    await B(page, 'weiter'); await warte(400); await page.screenshot({ path: path.join(OUT, 'quiz-4-frage.png') });
    await B(page, 'weiter'); await warte(700); await page.screenshot({ path: path.join(OUT, 'quiz-5-countdown.png') });
    await warte(1700); await B(page, 'wertung', 'pilot'); await warte(500); await page.screenshot({ path: path.join(OUT, 'quiz-6-liftoff.png') });
    await warte(2700); await page.screenshot({ path: path.join(OUT, 'quiz-7-aufloesung.png') });
    await B(page, 'neustart'); await B(page, 'schliessen');
    melde('Technik: Konsole ohne Fehler (Quiz)', log.fehler.length === 0, log.fehler.length ? log.fehler.join(' | ') : '0 Fehler');
    await ctx.close();
  }

  /* ---------- Quiz-Regeln (reduzierte Bewegung = ohne Countdown, schneller Durchlauf) ---------- */
  {
    const { ctx, page, log } = await seite({ reducedMotion: 'reduce' });
    await B(page, 'oeffnen'); await B(page, 'neustart'); await B(page, 'crew', ['Anna', 'Ben', 'Cem']);
    // Umfang
    const zaehler = { regeln: 0, planet: 0, frage: 0, 'crew-moment': 0, landung: 0 }; const fragen = []; const stationFrage = {};
    const momente = []; let letzterPlanet = -1;
    const momentText = () => { const t = s => { const e = document.querySelector('#q-main ' + s); return e ? e.textContent : ''; }; return { kicker: t('.q-kicker'), frage: t('h1'), hinweis: t('.q-sub') }; };
    await B(page, 'weiter');
    for (let n = 0; n < 200; n++) {
      const z = await Z(page);
      if (z.typ === 'frage') { letzterPlanet = z.planet; if (!z.aufgeloest) { zaehler.frage++; fragen.push(z.frage.text); stationFrage[z.frage.nummer] = { station: z.station, art: z.frage.art }; } }
      else { zaehler[z.typ]++; if (z.typ === 'crew-moment') momente.push(Object.assign({ station: z.station, nach: letzterPlanet + 1 }, await page.evaluate(momentText))); }
      if (z.gelandet) break;
      await B(page, 'weiter');
    }
    const regelnImBild = await (async () => { await B(page, 'gehe', 0); return page.evaluate(() => document.querySelectorAll('#q-main .q-regeln li').length); })();
    const soll = await page.evaluate(() => window.WAMOCON_QUIZ.daten.fragen);
    melde('Quiz: Umfang des Quiz', regelnImBild === 8 && zaehler.planet === 6 && zaehler.frage === 29 && zaehler['crew-moment'] === 6 && fragen[0].startsWith('Was ist WAIS') && fragen[28].startsWith('Für welchen Titel'),
      regelnImBild + ' Regeln, ' + zaehler.planet + ' Planeten, ' + zaehler.frage + ' Fragen (Daten: ' + soll + '), ' + zaehler['crew-moment'] + ' Crew-Momente; erste Frage "' + fragen[0] + '", letzte "' + fragen[28] + '"');

    // Crew-Momente
    const pm = momente[2] || { kicker: '', frage: '', hinweis: '' };
    melde('Quiz: Premieren-Moment nach dem dritten Planeten',
      pm.nach === 3 && pm.kicker === 'Crew-Moment · Premieren-Moment' && pm.frage === 'Was hast du 2026 zum ersten Mal gemacht?' && pm.hinweis.startsWith('Wer etwas hat, steht auf und sagt es in einem Satz'),
      'Station ' + pm.station + ' nach Planet ' + pm.nach + ': "' + pm.kicker + '" / "' + pm.frage + '" / "' + pm.hinweis + '"');
    const titel = momente.map(m => m.kicker.replace('Crew-Moment · ', ''));
    const uebrigeSoll = [
      ['Danke-Moment', 'Wer hat dir 2026 geholfen, ohne dass es jemand gesehen hat?'],
      ['Stolz-Moment', 'Welcher Moment 2026 hat dich stolz auf dieses Team gemacht?'],
      ['Ein-Wort-Runde', '2026 in einem einzigen Wort.'],
      ['Nachbar-Moment', 'Was wünschst du deinem linken Nachbarn für 2027?'],
      ['Crew-Schwur', 'Was nehmen wir als Crew mit ins Jahr 2027?']
    ];
    const uebrigeIst = momente.filter((m, i) => i !== 2).map((m, i) => [titel.filter((t, j) => j !== 2)[i], m.frage]);
    melde('Quiz: Die übrigen fünf Crew-Momente bleiben unverändert',
      JSON.stringify(uebrigeIst) === JSON.stringify(uebrigeSoll) && !titel.includes('Willkommens-Moment'),
      'Titel in Reihenfolge: ' + titel.join(', ') + '; Fragen der übrigen fünf ' + (JSON.stringify(uebrigeIst) === JSON.stringify(uebrigeSoll) ? 'wortgleich' : 'abweichend: ' + JSON.stringify(uebrigeIst)));
    await B(page, 'neustart'); await B(page, 'gehe', pm.station); await warte(250);
    await page.screenshot({ path: path.join(OUT, 'quiz-9-premieren-moment.png') });
    const mVor = await Z(page); const mAntwort = await B(page, 'wertung', 'pilot'); const mNach = await Z(page);
    melde('Quiz: Ein Crew-Moment lässt sich nicht werten',
      mVor.typ === 'crew-moment' && mVor.tank === 0 && !mAntwort.ok && mNach.tank === 0 && mNach.crew.every(c => c.punkte === 0) && mNach.station === pm.station,
      'Station ' + mVor.station + ' (' + mVor.typ + '): befehl("wertung", "pilot") → ok ' + mAntwort.ok + ', Meldung "' + mAntwort.fehler + '", Crew-Tank ' + mNach.tank + ' von ' + mNach.ziel + ', Punkte ' + mNach.crew.map(c => c.punkte).join('/'));

    // Wertung
    await B(page, 'neustart'); await B(page, 'gehe', stationFrage[1].station); await B(page, 'weiter');
    const w = [];
    for (const [name, wert] of [['Pilot richtig', 'pilot'], ['Crew rettet', 'crew'], ['keiner richtig', 'keiner']]) {
      await B(page, 'wertung', wert); const z = await Z(page);
      w.push({ name, pilot: z.pilot, punkte: z.crew[0].punkte, tank: z.tank });
    }
    melde('Quiz: Wertung einer aufgelösten Frage', w[0].pilot === 'Anna' && w[0].punkte === 1 && w[0].tank === 1 && w[1].punkte === 0 && w[1].tank === 1 && w[2].punkte === 0 && w[2].tank === 0, JSON.stringify(w));

    // Grenze 17 / 18
    await B(page, 'neustart');
    const wertbar = Object.keys(stationFrage).map(Number).filter(k => stationFrage[k].art !== 'live');
    async function treffer(nr) { await B(page, 'gehe', stationFrage[nr].station); await B(page, 'weiter'); await B(page, 'wertung', 'crew'); }
    for (let i = 0; i < 17; i++) await treffer(wertbar[i]);
    const letzte = (await Z(page)).stationen - 1;
    await B(page, 'gehe', letzte); await warte(250);
    const k17 = await page.evaluate(() => document.querySelector('#q-main .q-kicker').innerText);
    await treffer(wertbar[17]); await B(page, 'gehe', letzte); await warte(250);
    const k18 = await page.evaluate(() => document.querySelector('#q-main .q-kicker').innerText);
    await page.screenshot({ path: path.join(OUT, 'quiz-8-landung.png') });
    melde('Quiz: Crew-Ziel an der Grenze', k17.includes('Crew-Tank: 17 von 18') && k18.includes('Crew-Ziel erreicht: 18 von 18'), '17 Treffer → "' + k17 + '"; 18 Treffer → "' + k18 + '"');
    const dessert = await page.evaluate(() => ({ zu: document.getElementById('zahlen').classList.contains('zu'), werte: Array.from(document.querySelectorAll('#zahlen .wert')).map(e => e.textContent) }));
    melde('Seite: Dessert wird nach der Landung serviert (Zusatz)', !dessert.zu && dessert.werte[0] === '54', JSON.stringify(dessert));

    // Neuladen
    await B(page, 'neustart');
    for (const nr of [1, 2, 3]) await treffer(nr);
    await B(page, 'gehe', stationFrage[5].station);
    await page.reload(); await page.waitForFunction(() => document.documentElement.classList.contains('bereit'));
    const zr = await Z(page);
    melde('Quiz: Seite wird mitten im Spiel neu geladen', zr.frage && zr.frage.nummer === 5 && zr.tank === 3, 'nach Neuladen: Frage ' + (zr.frage && zr.frage.nummer) + ', Crew-Tank ' + zr.tank + ' von ' + zr.ziel);

    // Orchestrator
    await B(page, 'oeffnen'); await B(page, 'neustart'); await B(page, 'gehe', 0);
    const a1 = await B(page, 'weiter'); const z1 = await Z(page);
    melde('Quiz: Gültiger Befehl von außen', a1.ok && z1.typ === 'planet' && z1.planet === 0, 'befehl("weiter") → ok ' + a1.ok + ', Station zeigt ' + z1.typ + ' ' + (z1.planet + 1));
    await B(page, 'gehe', 0); const a2 = await B(page, 'loeschen'); const z2 = await Z(page);
    melde('Quiz: Unbekannter Befehl von außen', !a2.ok && a2.fehler === 'unbekannter Befehl' && z2.typ === 'regeln', 'befehl("loeschen") → ok ' + a2.ok + ', Meldung "' + a2.fehler + '", Station bleibt ' + z2.typ);
    await B(page, 'neustart'); await B(page, 'schliessen');

    // Bewegung reduziert
    await page.evaluate(() => window.scrollTo(0, 0)); await warte(600);
    const b1 = await page.screenshot(); await warte(900); const b2 = await page.screenshot();
    const anim = await page.evaluate(() => document.getAnimations().length);
    melde('Seite: Gast mit der Einstellung „Bewegung reduzieren“', Buffer.compare(b1, b2) === 0 && anim === 0, 'zwei Aufnahmen im Abstand von 0,9 s sind ' + (Buffer.compare(b1, b2) === 0 ? 'identisch' : 'verschieden') + ', laufende Animationen: ' + anim);
    fs.writeFileSync(path.join(OUT, 'desktop-ruhig.png'), b2);
    melde('Technik: Konsole ohne Fehler (reduzierte Bewegung)', log.fehler.length === 0, log.fehler.length ? log.fehler.join(' | ') : '0 Fehler');
    await ctx.close();
  }

  /* ---------- Ohne 3D ---------- */
  {
    const { ctx, page, log } = await seite({}, '?ohne3d=1');
    await warte(800);
    const o = await page.evaluate(() => ({
      klasse: document.documentElement.classList.contains('ohne-3d'),
      standbild: getComputedStyle(document.querySelector('.standbild')).display,
      schnee: getComputedStyle(document.getElementById('schnee')).display,
      gaenge: Array.from(document.querySelectorAll('.gang')).map(g => g.innerText.trim().length)
    }));
    await page.screenshot({ path: path.join(OUT, 'desktop-ohne-3d.png') });
    melde('Seite: Gerät ohne 3D-Grafik', o.klasse && o.standbild === 'block' && o.schnee === 'none' && o.gaenge.length === 5 && o.gaenge.every(n => n > 40) && log.fehler.length === 0,
      'Standbild sichtbar (' + o.standbild + '), Schneefeld aus (' + o.schnee + '), Zeichen je Kapitel ' + JSON.stringify(o.gaenge) + ', Konsolenfehler ' + log.fehler.length);
    await ctx.close();
  }

  /* ---------- Handy 390 × 844 ---------- */
  {
    const { ctx, page, log } = await seite({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await warte(3000);
    await page.screenshot({ path: path.join(OUT, 'handy-1-aperitif.png') });
    const breiten = []; const hoehe = await page.evaluate(() => document.documentElement.scrollHeight);
    let nr = 2;
    for (let y = 0; y <= hoehe; y += 700) {
      await page.evaluate(y => window.scrollTo(0, y), y); await warte(350);
      breiten.push(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)));
      if (y > 0 && y % 2100 === 0) await page.screenshot({ path: path.join(OUT, 'handy-' + (nr++) + '-y' + y + '.png') });
    }
    const zuBreit = await page.evaluate(() => Array.from(document.querySelectorAll('main *, .fuss *, .kopf *')).filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > 391 || r.left < -1) && !e.closest('.stempel') && getComputedStyle(e).position !== 'fixed'; }).slice(0, 5).map(e => e.tagName + '.' + e.className));
    melde('Seite: Anzeige bei 390 Pixel Breite', Math.max(...breiten) <= 390, 'größte Seitenbreite ' + Math.max(...breiten) + ' px über ' + breiten.length + ' Scrollpositionen (Seitenhöhe ' + hoehe + ' px); Elemente über den Rand: ' + JSON.stringify(zuBreit));
    await B(page, 'oeffnen'); await B(page, 'gehe', 2); await warte(500);
    await page.screenshot({ path: path.join(OUT, 'handy-quiz-frage.png') });
    const qb = await page.evaluate(() => document.getElementById('quiz').scrollWidth);
    melde('Technik: Quiz passt auf 390 Pixel', qb <= 390 && log.fehler.length === 0, 'Quizbreite ' + qb + ' px, Konsolenfehler ' + log.fehler.length + (log.fehler.length ? ': ' + log.fehler.join(' | ') : ''));
    await B(page, 'neustart'); await B(page, 'schliessen');
    await ctx.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'bericht.json'), JSON.stringify({ zeit: new Date().toISOString(), seite: SEITE, ergebnisse: erg }, null, 2));
  const fehl = erg.filter(e => !e.erfuellt).length;
  console.log('\n' + (erg.length - fehl) + ' von ' + erg.length + ' erfüllt');
  process.exit(fehl ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(2); });
