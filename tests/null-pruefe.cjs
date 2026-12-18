// Prüft: Ein alter Spielstand im Browser wird verworfen, das Quiz beginnt bei null; ein neuer Stand übersteht das Neuladen.
const path = require('path'), url = require('url'), fs = require('fs');
const { chromium } = require('C:/Users/Waleri Moretz/.claude/skills/gstack/node_modules/playwright-core');
(async () => {
  const basis = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  const d = fs.readdirSync(basis).filter(x => /^chromium-\d+$/.test(x)).sort((a, b) => parseInt(b.split('-')[1]) - parseInt(a.split('-')[1]))[0];
  const exe = ['chrome-win64', 'chrome-win'].map(s => path.join(basis, d, s, 'chrome.exe')).find(fs.existsSync);
  const b = await chromium.launch({ executablePath: exe, headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const seite = url.pathToFileURL(path.join(__dirname, '..', 'site', 'index.html')).href;
  await p.goto(seite); await p.waitForFunction(() => document.documentElement.classList.contains('bereit'));
  // alter Spielstand, wie ihn die Fassung von 16 Uhr abgelegt hätte: Station 12, 5 Treffer, Punkte verteilt
  await p.evaluate(() => localStorage.setItem('wmcQuiz26d', JSON.stringify({ players: ['Daniel','Elias','Erwin','Leon','Niko','Nurzhan','Olga','Waleri','Yordan'], correct: [2,1,1,0,0,0,0,0,0], joker: [true,false,false,false,false,false,false,false,false], res: { 0: 'r', 1: 'r', 2: 'c', 3: 'r', 4: 'r', 5: 'x' }, i: 12, step: 1 })));
  await p.reload(); await p.waitForFunction(() => document.documentElement.classList.contains('bereit'));
  const z = await p.evaluate(() => window.WAMOCON_QUIZ.zustand());
  const seiteText = await p.evaluate(() => ({ tank: document.getElementById('tankzahl').textContent, stand: document.getElementById('standtext').textContent, knopf: document.querySelector('[data-start] .t').textContent }));
  const null1 = { station: z.station, tank: z.tank, toasts: z.toasts, punkte: z.crew.map(c => c.punkte).join(''), joker: z.crew.filter(c => c.jokerGesetzt).length, crew: z.crew.length, seite: seiteText };
  // neuer Stand übersteht Neuladen
  await p.evaluate(() => { const q = window.WAMOCON_QUIZ; q.befehl('gehe', 2); q.befehl('weiter'); q.befehl('wertung', 'pilot'); });
  await p.reload(); await p.waitForFunction(() => document.documentElement.classList.contains('bereit'));
  const z2 = await p.evaluate(() => window.WAMOCON_QUIZ.zustand());
  await p.evaluate(() => window.WAMOCON_QUIZ.befehl('neustart'));
  console.log(JSON.stringify({ nachAltemStand: null1, nachNeuladenMitNeuemStand: { station: z2.station, tank: z2.tank } }));
  await b.close();
})().catch(e => { console.error('ABBRUCH', e.message); process.exit(2); });
