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
  g.to('.hero .text', {yPercent: -10, ease: 'none', scrollTrigger: {trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true}});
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

var VS = '#version 300 es\nprecision highp float;\n' +
'layout(location=0) in vec4 aR;layout(location=1) in vec2 aS1;layout(location=2) in vec2 aS2;layout(location=3) in vec2 aS3;layout(location=4) in vec2 aS4;\n' +
'uniform float uT;uniform vec4 uW;uniform vec2 uMitte;uniform float uGroesse;uniform float uSeite;uniform float uPx;uniform float uScroll;\n' +
'out float vA;\n' +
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
' gl_Position=vec4(p.x/uSeite,p.y,0.0,1.0);\n' +
' gl_PointSize=mix((1.0+aR.z*2.6)*mix(1.0,0.7,teil),1.5+aR.z*0.9,f)*uPx;\n' +
' vA=mix((0.10+aR.z*0.42)*mix(1.0,0.22,teil),0.9,f);\n' +
'}';
var FS = '#version 300 es\nprecision mediump float;\nin float vA;out vec4 o;\n' +
'void main(){float d=length(gl_PointCoord-0.5);float a=smoothstep(0.5,0.1,d)*vA;o=vec4(vec3(1.0,0.985,0.96)*a,a);}';

function programm(g, vs, fs) {
  function sh(typ, src) { var s = g.createShader(typ); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) || 'Shader'); return s; }
  var p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, vs)); g.attachShader(p, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || 'Programm');
  return p;
}

var felder = [], U = null, dpr = 1, start = performance.now(), intro = ruhig ? 1 : 0, schneeBereit = false;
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
    daten.forEach(function (d, j) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(j); gl.vertexAttribPointer(j, j === 0 ? 4 : 2, gl.FLOAT, false, 0, 0);
    });
    U = {}; ['uT', 'uW', 'uMitte', 'uGroesse', 'uSeite', 'uPx', 'uScroll'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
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
    if (f.form === 1) gw *= intro;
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
  gl.drawArrays(gl.POINTS, 0, N);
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
  rahmen();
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

window.WAMOCON_BUEHNE = {kugelnNeu: kugelnNeu, flocken: N, webgl: function () { return !!schneeBereit; }};

function los() {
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
