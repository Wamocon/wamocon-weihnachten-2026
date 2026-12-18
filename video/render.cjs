'use strict';
// Rendert video/film.html Bild für Bild zu einem MP4 (ohne Sprecher, mit leiser Tonfläche aus ffmpeg).
// Aufruf: node render.cjs [alles|bogen|ton]
//   bogen = nur Prüfung und Kontaktbogen, ton = nur Tonspur neu auf das vorhandene Bild legen
const path = require('path'), fs = require('fs'), os = require('os');
const { spawn, spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const { once } = require('events');
const { chromium } = require('C:/Users/Waleri Moretz/.claude/skills/gstack/node_modules/playwright-core');

const ROOT = path.resolve(__dirname, '..');
const FFMPEG = path.join(ROOT, 'node_modules', 'ffmpeg-static', 'ffmpeg.exe');
const FILM = path.join(__dirname, 'film.html');
const OUT_DIR = path.join(ROOT, 'site', 'assets', 'video');
const OUT = path.join(OUT_DIR, 'wamocon-quiz-erklaert_v01.mp4');
const POSTER = path.join(OUT_DIR, 'poster.jpg');
const BOGEN = path.join(ROOT, 'nachweis', 'video-kontaktbogen.jpg');
const MESS = path.join(ROOT, 'nachweis', 'video-messwerte.json');
const TMP = process.env.VIDEO_TMP || path.join(os.tmpdir(), 'wamocon-video-tmp');
const BILD = path.join(TMP, 'bild.tmp.mp4');
const MODUS = process.argv[2] || 'alles';
const FPS = 30;

function findeChrome() {
  const base = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  const dirs = fs.readdirSync(base).filter(d => /^chromium-\d+$/.test(d))
    .sort((a, b) => parseInt(b.split('-')[1], 10) - parseInt(a.split('-')[1], 10));
  for (const d of dirs) for (const sub of ['chrome-win64', 'chrome-win']) {
    const p = path.join(base, d, sub, 'chrome.exe');
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Kein Chromium unter ' + base);
}
function ff(args) {
  const r = spawnSync(FFMPEG, args, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
  if (r.status !== 0) throw new Error('ffmpeg ' + r.status + '\n' + String(r.stderr).slice(-1500));
  return String(r.stderr);
}
function messeTon(datei) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-nostats', '-i', datei, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
  const s = String(r.stderr), tail = s.slice(s.lastIndexOf('Summary:'));
  const I = /I:\s*(-?[\d.]+)\s*LUFS/.exec(tail), P = /Peak:\s*(-?[\d.]+)\s*dBFS/.exec(tail), L = /LRA:\s*(-?[\d.]+)\s*LU/.exec(tail);
  return { I: I ? parseFloat(I[1]) : null, TP: P ? parseFloat(P[1]) : null, LRA: L ? parseFloat(L[1]) : null };
}
function messeBild(datei) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-i', datei], { encoding: 'utf8' });
  const s = String(r.stderr);
  const d = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(s), v = /Video:\s*(\w+).*?,\s*(\d{3,5})x(\d{3,5}).*?([\d.]+)\s*fps/.exec(s), a = /Audio:\s*(\w+).*?(\d+)\s*Hz,\s*(\w+)/.exec(s);
  return {
    dauer: d ? (+d[1]) * 3600 + (+d[2]) * 60 + parseFloat(d[3]) : null,
    video: v ? { codec: v[1], breite: +v[2], hoehe: +v[3], fps: parseFloat(v[4]) } : null,
    audio: a ? { codec: a[1], hz: +a[2], kanaele: a[3] } : null,
    bytes: fs.statSync(datei).size
  };
}
function tonspur(DAUER, zusatzDb, ziel) {
  // Weiche Akkordfläche aus Sinustönen: C-Dur und a-Moll gleiten alle 16 s ineinander. Kein Sprecher.
  const a = '(0.5+0.5*sin(2*PI*t/16))', b = '(0.5-0.5*sin(2*PI*t/16))';
  const akk = v => `${a}*(0.30*sin(2*PI*${130.81 + v}*t)+0.22*sin(2*PI*${196.0 + v}*t)+0.18*sin(2*PI*${329.63 + v}*t)+0.10*sin(2*PI*${392.0 + v}*t))`
    + `+${b}*(0.30*sin(2*PI*${110.0 + v}*t)+0.22*sin(2*PI*${164.81 + v}*t)+0.18*sin(2*PI*${261.63 + v}*t)+0.10*sin(2*PI*${440.0 + v}*t))`
    + `+0.06*sin(2*PI*${523.25 + v}*t)*(0.5+0.5*sin(2*PI*0.13*t))`;
  const quelle = `aevalsrc=exprs=${akk(0)}|${akk(0.4)}:s=48000:d=${DAUER.toFixed(3)}`;
  const kette = [
    'lowpass=f=2400',
    'loudnorm=I=-14:TP=-1.5:LRA=11',
    'aresample=48000',
    'afade=t=in:st=0:d=1.5',
    `afade=t=out:st=${(DAUER - 2.5).toFixed(3)}:d=2.5`
  ];
  if (zusatzDb) kette.push(`volume=${zusatzDb.toFixed(2)}dB`);
  ff(['-y', '-hide_banner', '-loglevel', 'error', '-i', BILD, '-f', 'lavfi', '-i', quelle,
    '-map', '0:v:0', '-map', '1:a:0', '-filter:a', kette.join(','),
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', ziel]);
}

(async () => {
  const t00 = Date.now();
  for (const d of [TMP, OUT_DIR, path.dirname(BOGEN)]) fs.mkdirSync(d, { recursive: true });
  const exe = findeChrome();
  const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--allow-file-access-from-files', '--hide-scrollbars', '--force-color-profile=srgb'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const fehler = [];
  page.on('pageerror', e => fehler.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });
  await page.goto(pathToFileURL(FILM).href);
  await page.evaluate(() => window.bereit);
  const info = await page.evaluate(() => ({ DAUER: window.DAUER, szenen: window.SZENEN_INFO, schrift: window.SCHRIFT_OK, probleme: window.pruefe() }));
  const DAUER = info.DAUER, N = Math.round(DAUER * FPS);
  console.log('Chromium:', exe);
  console.log('DAUER', DAUER.toFixed(3), 's, Bilder', N, ', Schriften geladen:', info.schrift);
  for (const s of info.szenen) {
    console.log(`Szene ${s.nr} ${s.name}: Start ${s.start} s, Dauer ${s.dauer} s, ${s.zeichen} Zeichen, Standzeit ${s.standzeit} s | ` +
      s.zeilen.map(z => `${z.zeichen} Z: ${z.lesbar} s (Soll ${z.soll})`).join('; '));
  }
  const zuKurz = [];
  info.szenen.forEach(s => s.zeilen.forEach((z, k) => { if (z.lesbar + 1e-6 < z.soll) zuKurz.push(`Szene ${s.nr} Zeile ${k + 1}`); }));
  console.log('Layoutprobleme:', info.probleme.length ? info.probleme : 'keine', '| zu kurze Zeilen:', zuKurz.length ? zuKurz : 'keine', '| Seitenfehler:', fehler.length ? fehler : 'keine');
  if (!info.schrift) throw new Error('Schriften nicht geladen');
  if (DAUER < 55 || DAUER > 75) throw new Error('Länge außerhalb 55 bis 75 s: ' + DAUER);

  // Kontaktbogen: ein Standbild je Szene kurz vor dem Ausblenden
  for (const s of info.szenen) {
    const t = s.nr === info.szenen.length ? DAUER - 0.1 : s.start + s.dauer - 0.45;
    await page.evaluate(x => window.seek(x), t);
    await page.screenshot({ path: path.join(TMP, `k${s.nr}.jpg`), type: 'jpeg', quality: 90 });
  }
  ff(['-y', '-hide_banner', '-loglevel', 'error', '-framerate', '1', '-start_number', '1', '-i', path.join(TMP, 'k%d.jpg'),
    '-vf', 'scale=640:360,tile=3x3:padding=8:margin=8:color=0x101010', '-frames:v', '1', '-q:v', '3', BOGEN]);
  console.log('Kontaktbogen:', BOGEN);
  if (MODUS === 'bogen') { await browser.close(); return; }

  if (MODUS !== 'ton') {
    const enc = spawn(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-vf', 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', String(FPS),
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', BILD], { stdio: ['pipe', 'inherit', 'inherit'] });
    const fertig = once(enc, 'exit');
    for (let i = 0; i < N; i++) {
      await page.evaluate(x => window.seek(x), i / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
      if (!enc.stdin.write(buf)) await once(enc.stdin, 'drain');
      if (i % 300 === 0) console.log('Bild', i, '/', N, ((Date.now() - t00) / 1000).toFixed(0) + ' s');
    }
    enc.stdin.end();
    const [code] = await fertig;
    if (code !== 0) throw new Error('ffmpeg Bild: ' + code);
  }
  await browser.close();

  // Ton: erst loudnorm, dann messen und den Rest per fester Verstärkung auf -14 LUFS bringen
  const tmp1 = path.join(TMP, 'ton1.tmp.mp4'), tmp2 = OUT.replace(/\.mp4$/, '.tmp.mp4');
  tonspur(DAUER, 0, tmp1);
  const m1 = messeTon(tmp1);
  const korr = m1.I === null ? 0 : (-14 - m1.I);
  console.log('Ton nach loudnorm:', m1, 'Korrektur', korr.toFixed(2), 'dB');
  tonspur(DAUER, Math.abs(korr) > 0.2 ? korr : 0, tmp2);
  fs.renameSync(tmp2, OUT);
  ff(['-y', '-hide_banner', '-loglevel', 'error', '-ss', '3.6', '-i', OUT, '-frames:v', '1', '-q:v', '2', POSTER]);
  const mess = { datei: OUT, ...messeBild(OUT), ton: messeTon(OUT), bilder: N, szenen: info.szenen, layoutprobleme: info.probleme, seitenfehler: fehler };
  fs.writeFileSync(MESS, JSON.stringify(mess, null, 2), 'utf8');
  console.log('FERTIG', JSON.stringify({ dauer: mess.dauer, video: mess.video, audio: mess.audio, bytes: mess.bytes, ton: mess.ton }), ((Date.now() - t00) / 1000).toFixed(0) + ' s');
})().catch(e => { console.error('FEHLER', e && e.stack || e); process.exit(1); });
