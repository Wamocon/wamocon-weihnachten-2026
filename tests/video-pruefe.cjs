// Prüft die Wiedergabe des Erklärvideos im <video>-Element der Seite (Edge, weil Playwright-Chromium kein H.264 enthält).
const path = require('path'), url = require('url'), fs = require('fs');
const { chromium } = require('C:/Users/Waleri Moretz/.claude/skills/gstack/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const netz = []; p.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) netz.push(r.url()); });
  await p.goto(url.pathToFileURL(path.join(__dirname, '..', 'site', 'index.html')).href);
  await p.waitForFunction(() => document.documentElement.classList.contains('bereit'));
  const erg = await p.evaluate(async () => {
    const v = document.getElementById('film'); v.muted = true;
    document.getElementById('vorspeise').scrollIntoView();
    await v.play(); await new Promise(r => setTimeout(r, 2500)); v.pause();
    return { dauer: v.duration, breite: v.videoWidth, hoehe: v.videoHeight, zeitNach2_5s: v.currentTime, fehler: v.error ? v.error.message : null, note: document.getElementById('filmnote').textContent };
  });
  await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(__dirname, '..', 'nachweis', 'desktop-3-vorspeise-edge.png') });
  erg.anfragenInsInternet = netz.length;
  console.log(JSON.stringify(erg));
  fs.writeFileSync(path.join(__dirname, '..', 'nachweis', 'video-wiedergabe.json'), JSON.stringify(erg, null, 2));
  await b.close();
})().catch(e => { console.error('ABBRUCH', e.message); process.exit(2); });
