/* Bühne der Weihnachtsseite: Schnee, der sich je Gang zu einem Bild ordnet (WebGL2, eigene Shader),
   sechs Planeten als gerechnete Kugeln, Scroll-Gerüst (GSAP ScrollTrigger + Lenis), Einstiege.
   Ersatz ohne WebGL: ruhiges Standbild. Bei „Bewegung reduzieren“: kein Element bewegt sich von selbst. */
(function () {
'use strict';
var doc = document, html = doc.documentElement;
var ruhig = false;
try { ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
var param = new URLSearchParams(location.search);
if (param.get('ruhig') === '1') ruhig = true;
if (ruhig) html.classList.add('ruhig');
var QZ = window.WAMOCON_QUIZ || null;
var hatGsap = !!(window.gsap && window.ScrollTrigger);
if (!hatGsap) html.classList.add('ohne-gsap');
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function fmt(n) { return n.toLocaleString('de-DE'); }
function $(id) { return doc.getElementById(id); }

/* ---------- Inhalte aus den Quizdaten ---------- */
var D = QZ ? QZ.daten : null;
if (D) {
  Array.prototype.forEach.call(doc.querySelectorAll('[data-fragen]'), function (el) { el.textContent = D.fragen; });
  $('regeln').innerHTML = D.regeln.map(function (r, j) { return '<li><span class="nr">Regel ' + (j + 1) + ' von ' + D.regeln.length + '</span>' + r + '</li>'; }).join('');
  $('planeten').innerHTML = D.planeten.map(function (p, j) {
    return '<li class="planet" data-ein style="--v:' + (j % 3) + '"><div class="kugelhalter"><canvas class="kugel" width="224" height="224" data-planet="' + j + '" aria-hidden="true"></canvas></div>' +
      '<div><p class="mono">Planet ' + (j + 1) + ' · ' + p.fragen + ' Fragen</p><h3>' + esc(p.name) + '</h3><p>' + esc(p.text) + '</p></div></li>';
  }).join('');
  $('zahlen').innerHTML = D.zahlen.map(function (z, j) { return '<li><span class="wert" data-j="' + j + '">· · ·</span><span class="was">' + esc(z.was) + '</span></li>'; }).join('');
}

/* ---------- Stand des Quiz auf der Seite ---------- */
var serviert = false, aktPlanet = 0;
function zaehle(el, z) {
  if (ruhig) { el.textContent = z.vor + fmt(z.v); return; }
  var t0 = performance.now(), d = 1600;
  (function f(t) {
    var p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3);
    el.textContent = z.vor + fmt(Math.round(z.v * e));
    if (p < 1) requestAnimationFrame(f);
  })(t0);
}
function zeigeStand(z) {
  if (!z || !D) return;
  var lab = z.station < 0 ? 'Mission starten' : (z.gelandet ? 'Landung ansehen' : 'Mission fortsetzen');
  Array.prototype.forEach.call(doc.querySelectorAll('[data-start] .t'), function (el) { el.textContent = lab; });
  $('standtext').textContent = z.station < 0 ? 'Noch nicht gestartet' : 'Station ' + (z.station + 1) + ' von ' + z.stationen;
  $('tankzahl').textContent = z.tank + ' von ' + z.ziel;
  $('tankbalken').style.transform = 'scaleX(' + Math.min(1, z.tank / z.ziel) + ')';
  aktPlanet = z.planet != null && z.planet >= 0 ? z.planet : (z.gelandet ? -1 : 0);
  Array.prototype.forEach.call(doc.querySelectorAll('#planeten canvas.kugel'), function (c) { c.dataset.akzent = (+c.dataset.planet === aktPlanet) ? '1' : '0'; });
  if (z.gelandet && !serviert) {
    serviert = true; $('zahlen').classList.remove('zu');
    $('dessertnote').textContent = 'Die Mission ist gelandet, das Dessert ist serviert: sechs Zahlen aus unserem Jahr.';
    Array.prototype.forEach.call(doc.querySelectorAll('#zahlen .wert'), function (el) { zaehle(el, D.zahlen[+el.dataset.j]); });
  } else if (!z.gelandet && serviert) {
    serviert = false; $('zahlen').classList.add('zu');
    $('dessertnote').textContent = 'Das Dessert wird nach der Landung serviert. Bis dahin bleiben die Zahlen verdeckt, denn sie sind Teil des Quiz.';
    Array.prototype.forEach.call(doc.querySelectorAll('#zahlen .wert'), function (el) { el.textContent = '· · ·'; });
  }
  $('commander').textContent = z.gelandet && z.commander
    ? 'Commander 2027: ' + z.commander + '. Die erste Frage im Quiz 2027 kommt von dort. Jetzt alle nach vorn zum Crew-Foto.'
    : 'Wer am meisten richtig hat, wird Commander 2027 und schreibt die erste Frage im Quiz 2027.';
  pausiert = !!z.offen;
  if (lenis) { if (z.offen) lenis.stop(); else lenis.start(); }
  Array.prototype.forEach.call(doc.querySelectorAll('.kopf,main,.fuss'), function (el) { if (z.offen) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
  if (!z.offen) wecke();
}

/* ---------- Film ---------- */
var film = $('film');
if (film) {
  var quelle = film.querySelector('source');
  var keinFilm = function () { $('filmnote').textContent = 'Das Erklärvideo liegt noch nicht im Ordner assets/video.'; };
  if (quelle) quelle.addEventListener('error', keinFilm);
  film.addEventListener('error', keinFilm);
}

/* ---------- Scroll-Gerüst ---------- */
var lenis = null, pausiert = false;
if (!ruhig && window.Lenis) { try { lenis = new window.Lenis({duration: 1.05, smoothWheel: true}); } catch (e) { lenis = null; } }
if (hatGsap) {
  window.gsap.registerPlugin(window.ScrollTrigger);
  if (lenis) {
    lenis.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    window.gsap.ticker.lagSmoothing(0);
  }
} else if (lenis) {
  (function takt(t) { lenis.raf(t); requestAnimationFrame(takt); })(performance.now());
}
Array.prototype.forEach.call(doc.querySelectorAll('a[href^="#"]'), function (a) {
  if (a.hasAttribute('data-start')) return;
  a.addEventListener('click', function (e) {
    var ziel = doc.querySelector(a.getAttribute('href')); if (!ziel) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(ziel, {offset: 0}); else ziel.scrollIntoView({behavior: ruhig ? 'auto' : 'smooth'});
  });
});

/* Einstiege: Zeilen aus der Maske, Stempel, Etiketten */
function entschluesseln(el) {
  var ziel = el.dataset.text || (el.dataset.text = el.textContent);
  if (ruhig) { el.textContent = ziel; return; }
  var z = 'ABCDEFGHKLMNPRSTUVWXZ0123456789', t0 = performance.now(), d = 520;
  (function f(t) {
    var p = Math.min(1, (t - t0) / d), n = Math.floor(p * ziel.length), s = ziel.slice(0, n);
    for (var i = n; i < ziel.length; i++) s += (ziel[i] === ' ' || ziel[i] === '·') ? ziel[i] : z[(Math.random() * z.length) | 0];
    el.textContent = s; if (p < 1) requestAnimationFrame(f);
  })(t0);
}
if ('IntersectionObserver' in window && !ruhig) {
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('da');
      if (e.target.hasAttribute('data-code')) entschluesseln(e.target);
      io.unobserve(e.target);
    });
  }, {rootMargin: '0px 0px -8% 0px', threshold: 0.05});
  Array.prototype.forEach.call(doc.querySelectorAll('[data-ein],[data-code]'), function (el) { io.observe(el); });
} else {
  Array.prototype.forEach.call(doc.querySelectorAll('[data-ein]'), function (el) { el.classList.add('da'); });
}
if (hatGsap && !ruhig) {
  var g = window.gsap;
  g.fromTo('.hero .zeile>span', {y: 0, yPercent: 112}, {y: 0, yPercent: 0, duration: 0.95, ease: 'expo.out', stagger: 0.09, delay: 0.12});
  g.fromTo('.stempel', {scale: 1.6, rotate: -30, autoAlpha: 0}, {scale: 1, rotate: -12, autoAlpha: 1, duration: 0.32, ease: 'power3.in',
    scrollTrigger: {trigger: '.karte', start: 'bottom 92%', once: true}});
  g.to('.stempel', {rotate: -4, ease: 'none', immediateRender: false, scrollTrigger: {trigger: '.karte', start: 'bottom 60%', end: 'bottom top', scrub: true}});
}

/* ---------- Schnee (WebGL2) ---------- */
var canvas = $('schnee'), gl = null;
var mobil = Math.min(window.innerWidth, window.innerHeight) < 700;
var N = mobil ? 5000 : 11000;
Array.prototype.forEach.call(doc.querySelectorAll('[data-flocken]'), function (el) { el.textContent = fmt(N); });
if (param.get('ohne3d') !== '1') {
  try { if ('WebGL2RenderingContext' in window) gl = canvas.getContext('webgl2', {antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance'}); } catch (e) { gl = null; }
}
function zufall(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var rnd = zufall(20261218);

function probe(zeichne, W, H) {
  var c = doc.createElement('canvas'); c.width = W; c.height = H;
  var x = c.getContext('2d', {willReadFrequently: true});
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  zeichne(x, W, H);
  var d = x.getImageData(0, 0, W, H).data, pts = [];
  for (var i = 0; i < W * H; i++) if (d[i * 4 + 3] > 120) pts.push(i);
  var out = new Float32Array(N * 2);
  if (!pts.length) return out;
  for (var k = 0; k < N; k++) {
    var p = pts[(rnd() * pts.length) | 0], px = p % W, py = (p / W) | 0;
    out[k * 2] = ((px + rnd()) / W) * 2 - 1;
    out[k * 2 + 1] = (1 - ((py + rnd()) / H) * 2) * (H / W);
  }
  return out;
}
function stern(x, S) {
  var c = S / 2; x.beginPath();
  for (var i = 0; i < 16; i++) {
    var a = i * Math.PI / 8 - Math.PI / 2;
    var r = (i % 2) ? S * 0.085 : ((i % 4 === 0) ? S * 0.47 : S * 0.22);
    x[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * r, c + Math.sin(a) * r);
  }
  x.closePath(); x.fill();
}
function tafel(x, S) {
  x.fillRect(S * 0.06, S * 0.66, S * 0.88, S * 0.03);
  x.fillRect(S * 0.14, S * 0.69, S * 0.02, S * 0.22); x.fillRect(S * 0.84, S * 0.69, S * 0.02, S * 0.22);
  [[0.5, 0.32], [0.36, 0.44], [0.64, 0.44]].forEach(function (k) {
    x.fillRect(S * (k[0] - 0.018), S * k[1], S * 0.036, S * (0.66 - k[1]));
    x.beginPath(); x.ellipse(S * k[0], S * (k[1] - 0.075), S * 0.022, S * 0.052, 0, 0, Math.PI * 2); x.fill();
  });
  [0.17, 0.83].forEach(function (gx) {
    x.beginPath(); x.moveTo(S * (gx - 0.052), S * 0.45); x.quadraticCurveTo(S * (gx - 0.052), S * 0.57, S * gx, S * 0.57);
    x.quadraticCurveTo(S * (gx + 0.052), S * 0.57, S * (gx + 0.052), S * 0.45); x.closePath(); x.fill();
    x.fillRect(S * (gx - 0.007), S * 0.57, S * 0.014, S * 0.08); x.fillRect(S * (gx - 0.036), S * 0.646, S * 0.072, S * 0.014);
  });
}
function umlauf(x, S) {
  var kipp = -0.28, ca = Math.cos(kipp), sa = Math.sin(kipp), r = [0.085, 0.05, 0.07, 0.045, 0.095, 0.06];
  x.lineWidth = S * 0.007; x.beginPath(); x.ellipse(S * 0.5, S * 0.5, S * 0.42, S * 0.2, kipp, 0, Math.PI * 2); x.stroke();
  for (var i = 0; i < 6; i++) {
    var a = i * Math.PI / 3 + 0.5, ex = Math.cos(a) * S * 0.42, ey = Math.sin(a) * S * 0.2;
    x.beginPath(); x.arc(S * 0.5 + ex * ca - ey * sa, S * 0.5 + ex * sa + ey * ca, S * r[i], 0, Math.PI * 2); x.fill();
  }
}
function wort(x, W, H) {
  x.font = '400 ' + Math.round(H * 0.8) + 'px Questrial, "Century Gothic", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  var t = 'WAMOCON', m = x.measureText(t).width, s = Math.min(1, (W * 0.96) / m);
  x.save(); x.translate(W / 2, H / 2); x.scale(s, s); x.fillText(t, 0, H * 0.04); x.restore();
}

/* ---------- Anflug: Karte aus Schnee (Welt → Europa → Deutschland → Frankfurt → Europa-Allee 73) ---------- */
var KD = window.WAMOCON_KARTE || null, RAD = Math.PI / 180;
function merc(lat) { lat = Math.max(-85, Math.min(85, lat)); return Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)); }
var ZIEL = {lon: 8.6415, lat: 50.1068};                      /* ungefähre Lage der Europa-Allee 73, Schema */
var ZX = ZIEL.lon * RAD, ZY = merc(ZIEL.lat);
function gx(lon) { return lon * RAD - ZX; }
function gy(lat) { return merc(lat) - ZY; }
var STUFEN = ['Welt', 'Europa', 'Deutschland', 'Frankfurt am Main', 'Europa-Allee 73'];
var PINH = 0.0036 * RAD / Math.cos(ZIEL.lat * RAD);          /* halbe Bildhöhe der letzten Stufe */
var KAM = [
  {x: gx(10), y: (gy(79) + gy(-57)) / 2, hw: Math.PI, hh: (gy(79) - gy(-57)) / 2},
  {x: gx(11), y: (gy(68) + gy(34.5)) / 2, hw: 27 * RAD, hh: (gy(68) - gy(34.5)) / 2},
  {x: gx(10.4), y: (gy(55.2) + gy(47.1)) / 2, hw: 5.4 * RAD, hh: (gy(55.2) - gy(47.1)) / 2 * 1.12},
  {x: gx(8.66), y: gy(50.107), hw: 0.17 * RAD, hh: (gy(50.18) - gy(50.035)) / 2},
  {x: 0, y: PINH * 0.42, hw: PINH * 1.7, hh: PINH}
];
var MAIN = [[8.99, 50.131], [8.90, 50.121], [8.84, 50.120], [8.79, 50.126], [8.765, 50.117], [8.757, 50.107], [8.73, 50.105], [8.705, 50.107], [8.685, 50.1065], [8.667, 50.099], [8.645, 50.092], [8.61, 50.090], [8.58, 50.092], [8.545, 50.097], [8.51, 50.083], [8.47, 50.066], [8.42, 50.045], [8.36, 50.02]];
var ALLEE = [[8.654, 50.1088], [8.618, 50.104]];
var ORTE = {de: [10.4, 51.15], ffm: [ZIEL.lon, ZIEL.lat], main: [8.805, 50.1235], ev: [ZIEL.lon, ZIEL.lat], ziel: [ZIEL.lon, ZIEL.lat]};
var SICHT = {de: [-9, 1.55], ffm: [1.75, 2.6], main: [2.85, 3.45], ev: [2.85, 3.45], ziel: [3.8, 9]};
function ringeM(liste) {
  var t = KD.teiler;
  return liste.map(function (r) { var o = new Float64Array(r.length); for (var i = 0; i < r.length; i += 2) { o[i] = gx(r[i] / t); o[i + 1] = gy(r[i + 1] / t); } return o; });
}
function kasten(K, j) {
  var W = 900, x0, x1, y0, y1;
  if (j === 0) { x0 = gx(-170); x1 = gx(190); y0 = gy(-57); y1 = gy(79); W = 1000; }
  else { var dw = Math.max(K.hw, K.hh * 1.9) * 1.08, dh = Math.max(K.hh, K.hw) * 1.08; x0 = K.x - dw; x1 = K.x + dw; y0 = K.y - dh; y1 = K.y + dh; }
  var s = W / (x1 - x0);
  return {x0: x0, y1: y1, s: s, W: W, H: Math.max(8, Math.round((y1 - y0) * s))};
}
function pfad(x, ringe, B, dx) {
  x.beginPath();
  for (var i = 0; i < ringe.length; i++) {
    var r = ringe[i];
    for (var j = 0; j < r.length; j += 2) { var px = (r[j] + (dx || 0) - B.x0) * B.s, py = (B.y1 - r[j + 1]) * B.s; if (j) x.lineTo(px, py); else x.moveTo(px, py); }
    x.closePath();
  }
}
function linie2(x, pkt, B) {
  x.beginPath();
  pkt.forEach(function (p, i) { var px = (gx(p[0]) - B.x0) * B.s, py = (B.y1 - gy(p[1])) * B.s; if (i) x.lineTo(px, py); else x.moveTo(px, py); });
}
/* Zeichnet in eine Fläche und verteilt n Flocken nach der Deckkraft der Zeichnung; Ergebnis in Kartenkoordinaten */
function streue(B, zeichne, ziel, von, bis) {
  var c = doc.createElement('canvas'); c.width = B.W; c.height = B.H;
  var x = c.getContext('2d', {willReadFrequently: true});
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  zeichne(x, B);
  var d = x.getImageData(0, 0, B.W, B.H).data, idx = [];
  for (var i = 0; i < B.W * B.H; i++) if (d[i * 4 + 3] > 12) idx.push(i);
  if (!idx.length) return 0;
  for (var k = von; k < bis; k++) {
    var p = idx[(rnd() * idx.length) | 0];
    for (var v = 0; v < 24 && rnd() * 255 > d[p * 4 + 3]; v++) p = idx[(rnd() * idx.length) | 0];
    ziel[k * 2] = B.x0 + ((p % B.W) + rnd()) / B.s;
    ziel[k * 2 + 1] = B.y1 - (((p / B.W) | 0) + rnd()) / B.s;
  }
  return idx.length;
}
/* lässt die Zeichnung um die Kameramitte K weich auslaufen (r in halben Bildhöhen) */
function blende(x, b, K, r, kern) {
  var mx = (K.x - b.x0) * b.s, my = (b.y1 - K.y) * b.s, g = x.createRadialGradient(mx, my, 0, mx, my, K.hh * r * b.s);
  g.addColorStop(0, '#fff'); g.addColorStop(kern, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.save(); x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, b.W, b.H); x.restore();
}
function stanze(x, f) { x.save(); x.globalCompositeOperation = 'destination-out'; f(); x.restore(); }
function nadel(x, zx, zy, hp, rand) {
  var r = hp * 0.36, cy = zy - hp + r, a = Math.asin(r / (hp - r));
  x.beginPath(); x.arc(zx, cy, r + rand, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.moveTo(zx, zy + rand * 1.6); x.lineTo(zx + (r + rand) * Math.cos(a), cy + (r + rand) * Math.sin(a)); x.lineTo(zx - (r + rand) * Math.cos(a), cy + (r + rand) * Math.sin(a)); x.closePath(); x.fill();
  return {r: r, cy: cy};
}
var nRot = 0;
function karteBauen() {
  if (!KD) return null;
  var land = ringeM(KD.land), de110 = ringeM(KD.de110), de50 = ringeM(KD.de50), nah = ringeM(KD.nah);
  nRot = Math.round(N * 0.07);
  var nW = N - nRot, G = [], TAU = Math.PI * 2;
  for (var j = 0; j < 5; j++) G.push(new Float32Array(N * 2));
  var B = KAM.map(kasten);
  /* 1 Welt */
  streue(B[0], function (x, b) {
    [-TAU, 0, TAU].forEach(function (dx) { pfad(x, land, b, dx); x.fill('evenodd'); });
    stanze(x, function () { pfad(x, de110, b); x.fill(); x.lineWidth = 2; x.stroke(); });
  }, G[0], 0, nW);
  streue(B[0], function (x, b) { pfad(x, de110, b); x.fill(); x.lineWidth = 1.5; x.stroke(); }, G[0], nW, N);
  /* 2 Europa */
  streue(B[1], function (x, b) {
    pfad(x, land, b); x.globalAlpha = 0.5; x.fill('evenodd'); x.globalAlpha = 1; x.lineWidth = 1.8; x.stroke();
    blende(x, b, KAM[1], 1.5, 0.52);
    stanze(x, function () { pfad(x, de110, b); x.fill(); x.lineWidth = 3; x.stroke(); });
  }, G[1], 0, nW);
  streue(B[1], function (x, b) { pfad(x, de110, b); x.fill(); }, G[1], nW, N);
  /* 3 Deutschland: Fläche weiß, Grenze und Frankfurt rot, Nachbarn dünn */
  streue(B[2], function (x, b) {
    x.globalAlpha = 0.17; pfad(x, nah, b); x.fill('evenodd');
    x.globalAlpha = 1; blende(x, b, KAM[2], 1.9, 0.45);
    pfad(x, de50, b); x.fill('evenodd');
    stanze(x, function () { x.beginPath(); x.arc(-b.x0 * b.s, b.y1 * b.s, 15, 0, TAU); x.fill(); });
  }, G[2], 0, nW);
  streue(B[2], function (x, b) {
    pfad(x, de50, b); x.lineWidth = 3; x.stroke();
    x.beginPath(); x.arc(-b.x0 * b.s, b.y1 * b.s, 8, 0, TAU); x.fill();
  }, G[2], nW, N);
  /* 4 Frankfurt, schematisch: Stadt als Körnung, Main als Band, Europa-Allee als Linie */
  streue(B[3], function (x, b) {
    var mx = (gx(8.672) - b.x0) * b.s, my = (b.y1 - gy(50.116)) * b.s, rr = 0.3 * RAD * b.s;
    var gr = x.createRadialGradient(mx, my, 0, mx, my, rr); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.11)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.035)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, b.W, b.H); x.fillStyle = '#fff';
    stanze(x, function () { linie2(x, MAIN, b); x.lineWidth = 26; x.stroke(); });
    linie2(x, MAIN, b); x.lineWidth = 10; x.stroke();
    stanze(x, function () { linie2(x, ALLEE, b); x.lineWidth = 12; x.stroke(); });
    linie2(x, ALLEE, b); x.lineWidth = 3; x.stroke();
    stanze(x, function () { x.beginPath(); x.arc(-b.x0 * b.s, b.y1 * b.s, 26, 0, TAU); x.fill(); });
  }, G[3], 0, nW);
  streue(B[3], function (x, b) {
    var zx = -b.x0 * b.s, zy = b.y1 * b.s;
    x.beginPath(); x.arc(zx, zy, 17, 0, TAU); x.lineWidth = 3; x.stroke();
    x.beginPath(); x.arc(zx, zy, 5.5, 0, TAU); x.fill();
  }, G[3], nW, N);
  /* 5 Stecknadel auf der Europa-Allee, schematisch */
  var b5 = B[4], hp = 2 * KAM[4].hh * b5.s * 0.5, zx5 = -b5.x0 * b5.s, zy5 = b5.y1 * b5.s;
  var kipp = -Math.atan2(gy(ALLEE[0][1]) - gy(ALLEE[1][1]), gx(ALLEE[0][0]) - gx(ALLEE[1][0]));
  streue(b5, function (x) {
    x.save(); x.translate(zx5, zy5); x.rotate(kipp);
    x.lineWidth = 2.5;
    [-15, 15].forEach(function (o) { x.beginPath(); x.moveTo(-900, o); x.lineTo(900, o); x.stroke(); });
    x.lineWidth = 2; x.globalAlpha = 0.8;
    for (var q = -5; q < 5; q++) {
      var bx = q * 190 + 22;
      x.strokeRect(bx, -150, 150, 100);
      x.strokeRect(bx + (q % 2 ? 0 : 30), 50, q % 2 ? 150 : 110, 86);
    }
    x.restore();
    stanze(x, function () { nadel(x, zx5, zy5, hp, 12); });
  }, G[4], 0, nW);
  streue(b5, function (x) {
    var m = nadel(x, zx5, zy5, hp, 0);
    stanze(x, function () { x.beginPath(); x.arc(zx5, m.cy, m.r * 0.42, 0, TAU); x.fill(); });
  }, G[4], nW, N);
  return G;
}
/* Kamera zwischen zwei Stufen: reiner Zoom um einen festen Bildpunkt, damit nichts schwimmt */
function passend(K, FW, FH) { return Math.min(FW / (2 * K.hw), FH / (2 * K.hh)) * 0.94; }
function kamera(u, FW, FH) {
  var i = Math.min(3, Math.floor(u)), t = u - i, a = KAM[i], b = KAM[i + 1];
  var za = passend(a, FW, FH), zb = passend(b, FW, FH), z = za * Math.pow(zb / za, t), n = 1 / za - 1 / zb;
  var sx = (b.x - a.x) / n, sy = (b.y - a.y) / n;
  return {x: a.x + sx / za - sx / z, y: a.y + sy / za - sy / z, z: z};
}

var VS = '#version 300 es\nprecision highp float;\n' +
'layout(location=0) in vec4 aR;layout(location=1) in vec2 aS1;layout(location=2) in vec2 aS2;layout(location=3) in vec2 aS3;layout(location=4) in vec2 aS4;\n' +
'layout(location=5) in vec2 aG1;layout(location=6) in vec2 aG2;layout(location=7) in vec2 aG3;layout(location=8) in vec2 aG4;layout(location=9) in vec2 aG5;layout(location=10) in float aF;\n' +
'uniform float uT;uniform vec4 uW;uniform vec2 uMitte;uniform float uGroesse;uniform float uSeite;uniform float uPx;uniform float uScroll;\n' +
'uniform vec2 uKam;uniform float uZoom;uniform vec2 uKOrt;uniform float uStufe;uniform float uK;uniform vec4 uFen;\n' +
'out float vA;out float vRot;\n' +
'void main(){\n' +
' float sp=0.03+aR.z*0.07;\n' +
' float y=1.0-mod(aR.y*2.0+uT*sp-uScroll*(0.18+aR.z*0.42),2.0);\n' +
' float x=(aR.x*2.0-1.0)*uSeite+sin(uT*0.33+aR.w*6.283)*0.028*(0.5+aR.z);\n' +
' vec2 schnee=vec2(x,y);\n' +
' float roh=uW.x+uW.y+uW.z+uW.w;\n' +
' float summe=clamp(roh,0.0,1.0);\n' +
' vec2 ziel=(aS1*uW.x+aS2*uW.y+aS3*uW.z+aS4*uW.w)/max(roh,0.0001);\n' +
' float teil=step(0.16,fract(aR.w*7.31));\n' +
' float f=smoothstep(aR.w*0.55,aR.w*0.55+0.45,summe)*teil;\n' +
' vec2 form=uMitte+ziel*uGroesse+vec2(sin(uT*0.9+aR.x*40.0),cos(uT*0.8+aR.y*40.0))*0.0035;\n' +
' vec2 p=mix(schnee,form,f);\n' +
' p.y+=sin(f*3.14159)*0.07*(aR.z-0.5);\n' +
' float gr=(1.0+aR.z*2.6)*mix(1.0,0.7,teil);\n' +
' float pg=mix(gr,1.5+aR.z*0.9,f);\n' +
' vA=mix((0.10+aR.z*0.42)*mix(1.0,0.22,teil),0.9,f);\n' +
' vRot=0.0;\n' +
' if(uK>0.0){\n' +
'  float k=floor(min(uStufe,3.999));float fr=uStufe-k;\n' +
'  vec2 ga=k<0.5?aG1:(k<1.5?aG2:(k<2.5?aG3:aG4));\n' +
'  vec2 gb=k<0.5?aG2:(k<1.5?aG3:(k<2.5?aG4:aG5));\n' +
'  float zz=fract(aR.y*5.3+aR.w*3.1)*0.5;\n' +
'  float fl=smoothstep(zz,zz+0.5,fr);\n' +
'  vec2 qa=(ga-uKam)*uZoom;vec2 qb=(gb-uKam)*uZoom;\n' +
'  qa*=min(1.0,3.2/max(length(qa),0.0001));qb*=min(1.0,3.2/max(length(qb),0.0001));\n' +
'  vec2 kp=uKOrt+mix(qa,qb,fl)+vec2(sin(uT*0.9+aR.x*40.0),cos(uT*0.8+aR.y*40.0))*0.0022;\n' +
'  float fk=smoothstep(aR.w*0.55,aR.w*0.55+0.45,uK)*teil;\n' +
'  vec2 dd=min(kp-uFen.xy,uFen.zw-kp);\n' +
'  float innen=smoothstep(0.0,0.07,min(dd.x,dd.y));\n' +
'  p=mix(p,kp,fk);\n' +
'  pg=mix(pg,(1.45+aR.z*0.85)*(1.0+aF*0.3),fk);\n' +
'  vA=mix(vA,mix(0.86,1.0,aF)*innen,fk);\n' +
'  vRot=aF*fk;\n' +
' }\n' +
' gl_Position=vec4(p.x/uSeite,p.y,0.0,1.0);\n' +
' gl_PointSize=pg*uPx;\n' +
'}';
var FS = '#version 300 es\nprecision mediump float;\nin float vA;in float vRot;out vec4 o;\n' +
'void main(){float d=length(gl_PointCoord-0.5);float a=smoothstep(0.5,0.1,d)*vA;o=vec4(mix(vec3(1.0,0.985,0.96),vec3(0.957,0.055,0.055),vRot)*a,a);}';

function programm(g, vs, fs) {
  function sh(typ, src) { var s = g.createShader(typ); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) || 'Shader'); return s; }
  var p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, vs)); g.attachShader(p, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || 'Programm');
  return p;
}

var felder = [], U = null, dpr = 1, start = performance.now(), intro = ruhig ? 1 : 0, schneeBereit = false, hatKarte = false;
function sammleFelder() {
  felder = Array.prototype.map.call(doc.querySelectorAll('.formfeld[data-form]'), function (el) { return {el: el, form: +el.dataset.form, hy: parseFloat(el.dataset.hy) || 1}; });
}
function groesse() {
  if (!gl) return;
  dpr = Math.min(window.devicePixelRatio || 1, mobil ? 1.25 : 1.5);
  var w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
}
function schneeStart() {
  if (!gl) { html.classList.add('ohne-3d'); return; }
  try {
    var prog = programm(gl, VS, FS); gl.useProgram(prog);
    var r = new Float32Array(N * 4); for (var i = 0; i < N * 4; i++) r[i] = rnd();
    var daten = [r, probe(stern, 256, 256), probe(tafel, 256, 256), probe(umlauf, 256, 256), probe(wort, 640, 160)];
    var karte = null;
    try { karte = karteBauen(); } catch (e) { karte = null; }
    var rot = new Float32Array(N);
    if (karte) {
      /* die letzten Flocken tragen die rote Markierung; sie gehören immer zu den Flocken, die Bilder formen */
      for (var q = N - nRot; q < N; q++) { rot[q] = 1; var wq = r[q * 4 + 3]; while (((wq * 7.31) % 1) < 0.2) wq = rnd(); r[q * 4 + 3] = wq; }
      daten = daten.concat(karte);
    } else { for (var e5 = 0; e5 < 5; e5++) daten.push(new Float32Array(N * 2)); }
    daten.push(rot); hatKarte = !!karte;
    daten.forEach(function (d, j) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(j); gl.vertexAttribPointer(j, j === 0 ? 4 : (j === 10 ? 1 : 2), gl.FLOAT, false, 0, 0);
    });
    U = {}; ['uT', 'uW', 'uMitte', 'uGroesse', 'uSeite', 'uPx', 'uScroll', 'uKam', 'uZoom', 'uKOrt', 'uStufe', 'uK', 'uFen'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); html.classList.add('ohne-3d'); schneeBereit = false; });
    sammleFelder(); groesse(); schneeBereit = true; start = performance.now();
  } catch (e) { gl = null; html.classList.add('ohne-3d'); }
}
function schneeBild(jetzt) {
  if (!schneeBereit) return;
  var vw = window.innerWidth, vh = window.innerHeight, seite = vw / vh;
  var w = [0, 0, 0, 0], mx = 0, my = 0, gs = 0, sum = 0;
  for (var i = 0; i < felder.length; i++) {
    var f = felder[i], r = f.el.getBoundingClientRect(); if (!r.width) continue;
    var cy = r.top + r.height / 2;
    var gw = Math.min((cy + vh * 0.12) / (vh * 0.34), (vh * 1.12 - cy) / (vh * 0.34));
    gw = gw < 0 ? 0 : gw > 1 ? 1 : gw; gw = gw * gw * (3 - 2 * gw);
    if (gw <= 0) continue;
    w[f.form - 1] = Math.max(w[f.form - 1], gw);
    var cx = r.left + r.width / 2;
    mx += (((cx / vw) * 2 - 1) * seite) * gw; my += (1 - (cy / vh) * 2) * gw;
    gs += Math.min(r.width / vw * seite, r.height / vh / f.hy) * 0.95 * gw; sum += gw;
  }
  if (sum > 0) { mx /= sum; my /= sum; gs /= sum; }
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(U.uT, ruhig ? 0 : (jetzt - start) / 1000);
  gl.uniform4f(U.uW, w[0], w[1], w[2], w[3]);
  gl.uniform2f(U.uMitte, mx, my);
  gl.uniform1f(U.uGroesse, gs);
  gl.uniform1f(U.uSeite, seite);
  gl.uniform1f(U.uPx, dpr * Math.max(0.8, Math.min(1.4, vh / 900)));
  gl.uniform1f(U.uScroll, (window.scrollY || 0) / vh);
  var kg = hatKarte ? AN.gewicht * intro : 0;
  gl.uniform1f(U.uK, kg);
  if (kg > 0) {
    gl.uniform2f(U.uKam, AN.kx, AN.ky); gl.uniform1f(U.uZoom, AN.z); gl.uniform1f(U.uStufe, AN.stufe);
    gl.uniform2f(U.uKOrt, AN.ox, AN.oy); gl.uniform4f(U.uFen, AN.f0, AN.f1, AN.f2, AN.f3);
  }
  gl.drawArrays(gl.POINTS, 0, N);
}

/* ---------- Anflug: Fortschritt, Kamera, Beschriftung ---------- */
var heroEl = $('aperitif'), feldEl = $('kartenfeld'), stufeEl = $('anflugstufe');
var ortEls = {}; Array.prototype.forEach.call(doc.querySelectorAll('.ort[data-ort]'), function (el) { ortEls[el.dataset.ort] = el; });
var zielSpan = heroEl ? heroEl.querySelector('.zeile.ziel>span') : null;
var AN = {fortschritt: 0, stufe: 0, nummer: 1, name: STUFEN[0], fest: false, gewicht: 0, kx: 0, ky: 0, z: 1, ox: 0, oy: 0, f0: 0, f1: 0, f2: 0, f3: 0};
var anText = '', amZiel = null;
function festStand() { return ruhig || !schneeBereit || !hatKarte; }
function anflugBild() {
  if (!heroEl || !feldEl) return;
  var vw = window.innerWidth, vh = window.innerHeight, seite = vw / vh;
  var hr = heroEl.getBoundingClientRect(), weg = hr.height - vh, fest = festStand();
  var p = fest ? 1 : (weg > 1 ? Math.min(1, Math.max(0, -hr.top / weg)) : 0);
  var pk = Math.min(1, p / 0.9) * 4, i = Math.min(3, Math.floor(pk)), fr = Math.min(1, Math.max(0, (pk - i - 0.1) / 0.8));
  var u = i + fr * fr * fr * (fr * (fr * 6 - 15) + 10), nr = Math.min(4, Math.round(u));
  AN.fortschritt = p; AN.stufe = u; AN.nummer = nr + 1; AN.name = STUFEN[nr]; AN.fest = fest;
  var t = 'Anflug ' + (nr + 1) + ' / 5 · ' + STUFEN[nr];
  if (t !== anText) { anText = t; stufeEl.textContent = t; }
  heroEl.classList.toggle('unterwegs', p > 0.015);
  var ziel = u >= 3.82;
  if (ziel !== amZiel) {
    var war = amZiel; amZiel = ziel;
    heroEl.classList.toggle('am-ziel', ziel); heroEl.classList.toggle('verdeckt', !ziel);
    if (ziel && war === false && zielSpan) entschluesseln(zielSpan);
  }
  var r = feldEl.getBoundingClientRect(); if (!r.width || !r.height) { AN.gewicht = 0; return; }
  var cy = r.top + r.height / 2, cx = r.left + r.width / 2;
  var gw = Math.min((cy + vh * 0.12) / (vh * 0.34), (vh * 1.12 - cy) / (vh * 0.34));
  gw = gw < 0 ? 0 : gw > 1 ? 1 : gw; AN.gewicht = gw * gw * (3 - 2 * gw);
  var e = vh / 2, k = kamera(u, r.width / e, r.height / e);
  AN.kx = k.x; AN.ky = k.y; AN.z = k.z;
  AN.ox = ((cx / vw) * 2 - 1) * seite; AN.oy = 1 - (cy / vh) * 2;
  AN.f0 = ((r.left / vw) * 2 - 1) * seite; AN.f2 = ((r.right / vw) * 2 - 1) * seite; AN.f3 = 1 - (r.top / vh) * 2; AN.f1 = 1 - (r.bottom / vh) * 2;
  if (!schneeBereit || !hatKarte) return;
  for (var n in ortEls) {
    var el = ortEls[n], o = ORTE[n], s = SICHT[n];
    var sx = r.width / 2 + (gx(o[0]) - k.x) * k.z * e, sy = r.height / 2 - (gy(o[1]) - k.y) * k.z * e;
    var a = Math.min(1, Math.max(0, (u - s[0]) / 0.15)) * Math.min(1, Math.max(0, (s[1] - u) / 0.15)) * intro;
    if (sx < 8 || sy < 8 || sx > r.width - 8 || sy > r.height - 8) a = 0;
    el.style.opacity = a.toFixed(3);
    if (a > 0) {
      el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
      if (n === 'de') el.style.setProperty('--d', Math.max(46, 2 * 0.118 * k.z * e).toFixed(1) + 'px');
    }
  }
}
function anflugZu(nr) {
  if (!heroEl || festStand()) return false;
  var weg = heroEl.getBoundingClientRect().height - window.innerHeight;
  var y = heroEl.getBoundingClientRect().top + (window.scrollY || 0) + weg * 0.9 * (Math.min(5, Math.max(1, +nr || 1)) - 1) / 4 + (nr >= 5 ? weg * 0.04 : 0);
  if (lenis) lenis.scrollTo(y, {immediate: true, force: true}); else window.scrollTo(0, y);
  wecke(); return true;
}

/* ---------- Planeten als gerechnete Kugeln ---------- */
var G = 384, pc = doc.createElement('canvas'), pg = null, PU = null, kugeln = [];
pc.width = pc.height = G;
var PTYP = [0, 1, 2, 3, 1, 0], PSAAT = [0.11, 0.29, 0.47, 0.63, 0.81, 0.93];
var PVS = '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';
var PFS = '#version 300 es\nprecision highp float;\nuniform float uT,uSaat,uTyp,uAkzent,uR;out vec4 o;\n' +
'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' +
'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}\n' +
'float fbm(vec2 p){float a=0.5,s=0.0;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=0.5;}return s;}\n' +
'void main(){\n' +
' vec2 uv=(gl_FragCoord.xy/uR)*2.0-1.0;uv*=1.2;float r=length(uv);\n' +
' vec3 rot=vec3(0.957,0.055,0.055);vec3 col=vec3(0.0);float al=0.0;\n' +
' if(r<1.0){\n' +
'  float z=sqrt(1.0-r*r);vec3 nn=vec3(uv,z);float a=uT*0.2+uSaat*9.0;\n' +
'  vec3 q=vec3(nn.x*cos(a)+nn.z*sin(a),nn.y,-nn.x*sin(a)+nn.z*cos(a));\n' +
'  vec2 s=vec2(uSaat*31.0,uSaat*17.0);float m;\n' +
'  if(uTyp<0.5) m=fbm(vec2(q.y*5.5+fbm(q.xz*2.0+s)*0.9,q.x*0.7+q.z*0.5)+s);\n' +
'  else if(uTyp<1.5) m=smoothstep(0.38,0.62,fbm(q.xy*2.3+q.z*1.7+s));\n' +
'  else if(uTyp<2.5) m=1.0-abs(fbm(q.xy*3.1+q.zx*1.3+s)-0.5)*2.6;\n' +
'  else m=fbm(q.xy*5.0+q.yz*3.0+s)*0.6+step(0.6,n(q.xy*7.0+q.z*5.0+s))*0.4;\n' +
'  m=clamp(m,0.0,1.0);\n' +
'  vec3 L=normalize(vec3(-0.55,0.62,0.56));float d=max(dot(nn,L),0.0);float ton=mix(0.2,0.95,m);\n' +
'  col=vec3(ton,ton*0.985,ton*0.96)*(0.05+d*1.02);\n' +
'  col+=pow(max(dot(reflect(-L,nn),vec3(0.0,0.0,1.0)),0.0),38.0)*0.42;\n' +
'  float rim=pow(1.0-z,2.6);\n' +
'  col+=rot*rim*1.15*uAkzent+vec3(0.35)*rim*0.25*(1.0-uAkzent);\n' +
'  al=smoothstep(1.0,0.972,r);col*=al;\n' +
' }\n' +
' float halo=exp(-max(r-1.0,0.0)*12.0)*step(1.0,r)*0.45*uAkzent;\n' +
' col+=rot*halo;al=max(al,halo);o=vec4(col,al);\n' +
'}';
function kugelnNeu() {
  kugeln = Array.prototype.slice.call(doc.querySelectorAll('canvas.kugel'));
  if (!pg) kugeln.forEach(function (c) { c.classList.add('ersatz'); });
  else if (ruhig) kugelBild(0);
  wecke();
}
function kugelStart() {
  if (param.get('ohne3d') !== '1') {
    try { if ('WebGL2RenderingContext' in window) pg = pc.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false}); } catch (e) { pg = null; }
  }
  if (pg) {
    try {
      var p = programm(pg, PVS, PFS); pg.useProgram(p); PU = {};
      ['uT', 'uSaat', 'uTyp', 'uAkzent', 'uR'].forEach(function (n) { PU[n] = pg.getUniformLocation(p, n); });
      pg.viewport(0, 0, G, G); pg.clearColor(0, 0, 0, 0); pg.uniform1f(PU.uR, G);
    } catch (e) { pg = null; }
  }
  kugelnNeu();
}
var quizEl = $('quiz');
function kugelBild(jetzt) {
  if (!pg) return;
  var vh = window.innerHeight, t = ruhig ? 0 : (jetzt - start) / 1000;
  for (var i = 0; i < kugeln.length; i++) {
    var c = kugeln[i]; if (!c.isConnected) continue;
    var imQuiz = quizEl && quizEl.contains(c);
    if (pausiert !== imQuiz) continue;
    var r = c.getBoundingClientRect(); if (!r.width || r.bottom < -40 || r.top > vh + 40) continue;
    var j = +c.dataset.planet || 0;
    pg.uniform1f(PU.uT, t); pg.uniform1f(PU.uSaat, PSAAT[j % 6]); pg.uniform1f(PU.uTyp, PTYP[j % 6]); pg.uniform1f(PU.uAkzent, c.dataset.akzent === '1' ? 1 : 0);
    pg.clear(pg.COLOR_BUFFER_BIT); pg.drawArrays(pg.TRIANGLES, 0, 3);
    var x = c._x || (c._x = c.getContext('2d'));
    x.clearRect(0, 0, c.width, c.height); x.drawImage(pc, 0, 0, c.width, c.height);
  }
}

/* ---------- Takt ---------- */
var hud = $('hud'), linie = $('linie'), gaenge = Array.prototype.slice.call(doc.querySelectorAll('.gang')), hudText = '';
var GANGNR = {Aperitif: '01', Vorspeise: '02', Hauptgang: '03', Dessert: '04'};
function rahmen() {
  var max = Math.max(1, doc.documentElement.scrollHeight - window.innerHeight);
  linie.style.transform = 'scaleX(' + Math.min(1, Math.max(0, (window.scrollY || 0) / max)).toFixed(4) + ')';
  var name = 'Aperitif', mitte = window.innerHeight * 0.5;
  for (var i = 0; i < gaenge.length; i++) { if (gaenge[i].getBoundingClientRect().top <= mitte) name = gaenge[i].dataset.gang; }
  var t = 'Gang ' + GANGNR[name] + ' / 04 · ' + name;
  if (t !== hudText) { hudText = t; hud.textContent = t; }
}
var laeuft = false;
function bild(jetzt) {
  if (!ruhig && intro < 1) { var p = Math.min(1, Math.max(0, (jetzt - start - 350) / 2100)); intro = p * p * (3 - 2 * p); }
  rahmen(); anflugBild();
  if (!pausiert) schneeBild(jetzt);
  kugelBild(jetzt);
}
function schleife(jetzt) {
  if (doc.hidden || ruhig) { laeuft = false; return; }
  bild(jetzt); requestAnimationFrame(schleife);
}
function wecke() {
  if (ruhig) { requestAnimationFrame(function (t) { bild(t); }); return; }
  if (!laeuft) { laeuft = true; requestAnimationFrame(schleife); }
}
window.addEventListener('resize', function () { groesse(); wecke(); });
window.addEventListener('scroll', function () { if (ruhig) wecke(); }, {passive: true});
doc.addEventListener('visibilitychange', function () { if (!doc.hidden) wecke(); });

window.WAMOCON_BUEHNE = {kugelnNeu: kugelnNeu, flocken: N, webgl: function () { return !!schneeBereit; },
  anflug: function () { return {fortschritt: AN.fortschritt, stufe: AN.stufe, nummer: AN.nummer, name: AN.name, fest: AN.fest, rot: hatKarte ? nRot : 0, stufen: STUFEN.slice()}; },
  anflugZu: anflugZu};

function los() {
  if (heroEl) Array.prototype.forEach.call(heroEl.querySelectorAll('[data-ein]'), function (el) { el.classList.add('da'); });
  schneeStart(); kugelStart();
  if (QZ) { QZ.abonnieren(zeigeStand); zeigeStand(QZ.zustand()); }
  if (hatGsap) { try { window.ScrollTrigger.refresh(); } catch (e) {} }
  html.classList.add('bereit');
  wecke();
}
var gestartet = false;
function einmal() { if (gestartet) return; gestartet = true; requestAnimationFrame(function () { requestAnimationFrame(los); }); }
if (doc.fonts && doc.fonts.load) {
  Promise.all([doc.fonts.load('400 64px Questrial'), doc.fonts.ready]).then(einmal, einmal);
  setTimeout(einmal, 1500);
} else { einmal(); }
})();
