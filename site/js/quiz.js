/* WAMOCON Quiz 2026 · Mission 2026
   Inhalt (Fragen, Regeln, Crew-Momente, Wertung) aus dem bisherigen Quiz übernommen.
   Einzige inhaltliche Änderung: dritter Crew-Moment neu gefasst (Premieren-Moment, 18.12.2026).
   Neu: Gestaltung, Steuer-Schnittstelle window.WAMOCON_QUIZ für einen Orchestrator (WAIS). */
(function () {
'use strict';

var L = 'ABCD';
var TIMER = 20;       // Sekunden pro Frage
var CREW_GOAL = 18;   // so viele Treffer braucht die Crew gemeinsam

var PLANETS = {
  code:  {name: 'Planet Code', text: 'Repositories, Systeme und der Orchestrator'},
  erp:   {name: 'Planet ERP & Welt', text: 'Unsere Systeme bei Kunden, von Almaty bis Alanya'},
  acad:  {name: 'Planet Academy', text: 'Zertifikate, Ausbildung und Testlabor'},
  tech:  {name: 'Planet Hardware', text: 'Sparks, Workstation und Infrastruktur'},
  team:  {name: 'Planet Team & Kaffee', text: 'Menschen, Momente und 15.693 Tassen'},
  ziele: {name: 'Planet Ziele', text: 'Soll und Ist: Was ist aus den Zielen 2026 geworden?'}
};
var PKEYS = Object.keys(PLANETS);

var Q = [
 {p:'code', t:'mc', q:'Was ist WAIS, das im Oktober 2026 gestartet ist?', o:['Ein WLAN-System fürs Büro','Der Orchestrator der WAMOCON','Ein Abrechnungstool','Ein Chatbot für Kunden'], a:1, x:'<b>WAIS</b> ist der Orchestrator der WAMOCON. Gestartet im Oktober 2026, er wird gerade trainiert.'},
 {p:'code', t:'est', q:'Wie viele Systeme stehen heute auf wamocon.com/systeme?', v:54, u:'Systeme', x:'<b>54 Systeme in 8 Kategorien.</b> Von Damicon bis Geburtstagspilot. Wer am nächsten dran ist, gewinnt.'},
 {p:'code', t:'mc', q:'In welchem Zeitraum entstanden die ersten rund 50 Eigenentwicklungen?', o:['Januar bis März 2026','Juni bis September 2026','Februar bis Mai 2026','September bis Dezember 2026'], a:2, x:'<b>Februar bis Mai 2026</b>: rund 50 Apps in vier Monaten, alle auf der Website veröffentlicht.'},
 {p:'code', t:'mc', q:'Nur eines dieser Systeme gibt es wirklich. Welches?', o:['Klimmzug-Tracker','Meeting-Killer','Kaffee-Kompass','Blitzersafe'], a:3, x:'<b>Blitzersafe</b>: KI-Assistent für Bußgeldbescheide. Die anderen drei hätten wir aber auch gern.'},
 {p:'code', t:'est', q:'Wie viele Repositories hat WAMOCON inzwischen ungefähr?', v:200, u:'Repos', x:'<b>Rund 200 Repositories</b>, gebaut mit KI als Teammitglied.'},

 {p:'erp', t:'mc', q:'Welchen Betrieb steuert das Agrar-ERP Damicon als Beispiel?', o:['Eine Himbeerplantage','Eine Apfelplantage','Ein Weingut','Einen Erdbeerhof'], a:0, x:'<b>Eine Himbeerplantage</b>: Pflückrunden, Pflanzenschutz, Pflückerlohn und Gewinn an einem Ort.'},
 {p:'erp', t:'mc', q:'In welcher Stadt ist Damicon seit Ende Oktober 2026 produktiv?', o:['Astana','Almaty','Bischkek','Taschkent'], a:1, x:'<b>Almaty</b> in Kasachstan. Dort läuft unser Agrar-ERP seit Ende Oktober im Echtbetrieb.'},
 {p:'erp', t:'mc', q:'Welches dieser Systeme ist KEIN ERP-System von uns?', o:['CATI','AISTDOM','SAPperlot','Nico\'s Kitchen'], a:2, x:'<b>SAPperlot</b> gibt es nicht. Unsere ERP-Systeme: Damicon, CATI, DiTeLe, AISTDOM und Nico\'s Kitchen.'},
 {p:'erp', t:'mc', q:'In welcher türkischen Stadt war WAMOCON 2026 auf Akquise?', o:['Istanbul','Izmir','Antalya','Alanya'], a:3, x:'<b>Alanya.</b> Neben Almaty unser zweiter Akquise-Standort im Ausland.'},

 {p:'acad', t:'mc', q:'Welche Zulassung hat die Academy 2026 als Träger erreicht?', o:['AZAV-Trägerzulassung','ISO 27001','TÜV-Siegel Bildung','IHK-Prüfstelle'], a:0, x:'<b>AZAV-Trägerzulassung</b> im Oktober 2026, zusammen mit einer ersten Maßnahme.'},
 {p:'acad', t:'est', q:'Wie viele Personen im Team haben 2026 die ISTQB CTFL 4.0 bestanden?', v:10, u:'Personen', x:'<b>10 Personen.</b> Das ganze Team ist jetzt zertifiziert.'},
 {p:'acad', t:'mc', q:'Wann ist das Testlabor gestartet?', o:['01.08.2026','05.12.2026','15.10.2026','Noch gar nicht'], a:1, x:'<b>Am 05.12.2026</b>, mit vier Arbeitsplätzen.'},
 {p:'acad', t:'mc', q:'Leon und Elias haben am 01.08.2025 angefangen. Wo stehen sie heute?', o:['Im ersten Ausbildungsjahr','Kurz vor der Abschlussprüfung','Im zweiten Ausbildungsjahr als FIAE','Im dualen Studium'], a:2, x:'<b>Zweites Ausbildungsjahr als FIAE.</b> Das erste Jahr ist geschafft!'},
 {p:'acad', t:'mc', q:'Was folgte auf die KfBM-Präsentation bei der IHK mit Herrn Kaiser?', o:['Eine Absage','Ein Zeitungsartikel','Ein Förderbescheid','Eine Einladung vor die gesamte IHK Rhein-Main'], a:3, x:'<b>Einladung zur Vorstellung vor der IHK Rhein-Main</b> im Februar.'},
 {p:'acad', t:'mc', q:'Was hat WAMOCON bei Provadis und der BWS-Berufsschule angeboten?', o:['Einen Gastvortrag zu Test- und Qualitätsmanagement','Ein Sponsoring','Eine Stellenbörse','Einen Hackathon'], a:0, x:'<b>Gastvorträge zu Test- und Qualitätsmanagement.</b> Im Erstgespräch kam das gut an.'},

 {p:'tech', t:'est', q:'Wie viel GPU-Speicher hat jeder unserer drei Sparks?', v:128, u:'GB', x:'<b>128 GB</b> pro Spark, und davon haben wir drei.'},
 {p:'tech', t:'mc', q:'Wie viel Arbeitsspeicher hat die neue PC-Workstation?', o:['16 GB DDR4','32 GB DDR5','64 GB DDR5','128 GB DDR5'], a:2, x:'<b>64 GB DDR5</b> mit AMD Ryzen 9000 / Ryzen 7.'},
 {p:'tech', t:'mc', q:'Was kam 2026 zur IT-Infrastruktur dazu?', o:['Ein eigenes Rechenzentrum','Hardware-Firewalls und Monitore im Testlabor','Ein Glasfaser-Ring','Eine Serverfarm in Almaty'], a:1, x:'<b>Hardware-Firewalls</b> und neue Monitore an den vier Arbeitsplätzen im Testlabor.'},

 {p:'team', t:'est', q:'Wie viele Tassen hat die Kaffeemaschine 2026 ausgegeben?', v:3221, u:'Tassen', x:'<b>3.221 Tassen, nur 2026</b> (15.693 heute minus 12.472 im Vorjahr, alle Sorten zusammen). Das sind rund 13 Tassen pro Arbeitstag.'},
 {p:'team', t:'rank', q:'Bringt diese Getränke in die richtige Reihenfolge (Gesamtzähler der Maschine, 2025 und 2026).', r:[['Kaffee',11476],['Espresso',1139],['Latte macchiato',772],['Cappuccino',249]],
  alle:[['Kaffee',11476],['Espresso',1139],['Zwei Kaffee',933],['Latte macchiato',772],['Cappuccino',249],['Heißwasser',58],['Milchportion',58],['Flat White',32],['Ristretto',20],['Espresso doppio',5],['Espresso macchiato',4],['Zwei Ristretti',3],['Zwei Espressi',2],['Kaffee Spezial',2],['Heißwasser für Grüntee',1],['Gemahlener Kaffee',1],['2 Kaffee Spezial',0]], x:'Für jedes Getränk an der richtigen Stelle gibt es einen Punkt.'},
 {p:'team', t:'mc', q:'Wie oft wurde an unserer Maschine Grüntee zubereitet (Gesamtzähler 2025 und 2026)?', o:['Genau 1-mal','12-mal','58-mal','179-mal'], a:0, x:'<b>Genau 1-mal.</b> Und wer war das? Bitte melden!'},
 {p:'team', t:'est', q:'Die Azubis haben Instagram in einer Woche von 10.000 Klicks auf wie viele gebracht?', v:62000, u:'Klicks', x:'<b>62.000 Klicks</b> in einer Woche. Respekt an die Azubis!'},
 {p:'team', t:'mc', q:'Staffelübergabe im Projekt Quest: Wie viel Projektzeit ging dabei verloren?', o:['2 Wochen','1 Monat','Ca. 2,5 Monate','Ein halbes Jahr'], a:2, x:'<b>Rund 2,5 Monate.</b> Dazu kamen drei neue Projekte, die verloren gingen. Auch das gehört zum Jahr.'},
 {p:'team', t:'live', q:'Wer ist der Klimmzug-König 2026?', x:'Live-Frage: Das Team entscheidet, gern mit Beweis an der Stange.'},
 {p:'team', t:'live', q:'Daniel, was macht unsere automatisierte Marketing-Fabrik?', x:'Live-Runde: Daniel erklärt in 60 Sekunden. Dazu die Frage an alle: Wie viele Follower hat unser YouTube-Kanal heute?'},

 {p:'ziele', t:'mc', q:'Welche beiden Vorhaben sind 2026 noch nicht fertig geworden?', o:['Testlabor und AZAV','WAIS-2-Projektpipeline und automatisiertes Marketing','CTFL fürs Team und Sparks','Damicon und DiTeLe'], a:1, x:'<b>Die WAIS-2-Projektpipeline und das automatisierte Marketing.</b> Die kommen 2027.'},
 {p:'ziele', t:'est', q:'Wie viele Personentage wurden 2026 extern in Projekten geleistet?', v:900, u:'PT', x:'<b>Rund 900 Personentage</b> extern. Intern waren es nach erster Schätzung über 2.000 PT.'},
 {p:'ziele', t:'mc', q:'Welches Turnier wurde auf 2027 verschoben?', o:['Das Klimmzug-Duell','Das Tischkicker-Turnier','Die Power Week','Der Tough Mudder'], a:1, x:'<b>Das Tischkicker-Turnier.</b> 2027 wird nachgeholt!'},
 {p:'ziele', t:'mc', q:'Für welchen Titel ist WAMOCON 2026 neben dem KI-Innovator nominiert?', o:['Arbeitgeber des Jahres','Start-up des Jahres','Unternehmen der Zukunft','Digital Champion'], a:2, x:'<b>Unternehmen der Zukunft.</b> Das Siegel KI-Innovator gilt bis Dezember 2027.'}
];

var MOMENTS = [
 {t:'Danke-Moment', q:'Wer hat dir 2026 geholfen, ohne dass es jemand gesehen hat?', h:'Zwei, drei Leute sagen es der Person direkt, mit Namen. Applaus für jede Antwort.'},
 {t:'Stolz-Moment', q:'Welcher Moment 2026 hat dich stolz auf dieses Team gemacht?', h:'Wer mag, erzählt in einem Satz. Kein Moment ist zu klein.'},
 {t:'Premieren-Moment', q:'Was hast du 2026 zum ersten Mal gemacht?', h:'Wer etwas hat, steht auf und sagt es in einem Satz: erstes Repo, erste Präsentation, erstes Zertifikat, erster Kunde. Applaus für jeden.'},
 {t:'Ein-Wort-Runde', q:'2026 in einem einzigen Wort.', h:'Reihum im Uhrzeigersinn, jeder genau ein Wort. Schnell und ohne Nachdenken!'},
 {t:'Nachbar-Moment', q:'Was wünschst du deinem linken Nachbarn für 2027?', h:'Alle gleichzeitig zum Nachbarn drehen. Dann zwei, drei Wünsche laut für alle.'},
 {t:'Crew-Schwur', q:'Was nehmen wir als Crew mit ins Jahr 2027?', h:'Ein gemeinsamer Satz, den alle zusammen laut sagen. Danach: Anflug auf die Landung.'}
];

var REGELN = [
 '<b>Die ganze Crew fliegt mit.</b> Alle machen mit, und jeder trinkt einen Kurzen, ohne Ausnahme. Den Treibstoff wählt jeder selbst: mit oder ohne Alkohol.',
 '<b>Pilot im Uhrzeigersinn.</b> Jede Frage hat einen Piloten und ' + TIMER + ' Sekunden. Liegt er daneben: „Houston, wir haben ein Problem!“ Die Crew darf retten.',
 '<b>Treffer = Liftoff</b> Alle zählen „3, 2, 1, Liftoff!“, der Pilot trinkt.',
 '<b>Fehler = Crew-Toast</b> Der Pilot steht auf: „2026 habe ich gelernt …“ Dann trinken alle.',
 '<b>Rettungsmission</b> Rettet jemand aus der Crew, stoßen Pilot und Retter zusammen an.',
 '<b>Claude-Joker</b> Einmal pro Person: Frag einen Kollegen als deine KI. KI prüft, der Mensch entscheidet.',
 '<b>Crew-Tank</b> Jede richtige Antwort, ob Pilot oder Rettung, füllt den Tank. Bei ' + CREW_GOAL + ' Treffern hat die Crew die Mission gemeinsam geschafft.',
 '<b>Landung</b> Wer am meisten richtig hat, wird <b>Commander 2027</b> und schreibt die erste Frage im Quiz 2027. Zum Schluss: Crew-Foto.'
];

/* ---------- Zustand ---------- */
var DEF = {players:['Daniel','Elias','Erwin','Leon','Niko','Nurzhan','Olga','Waleri','Yordan'], correct:[], joker:[], res:{}, i:-1, step:0};
var LS = {
  get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
// Neuer Speicherschlüssel seit 18.12.2026, 17:45 Uhr: ältere Spielstände (Schlüssel wmcQuiz26d) zählen nicht mehr, das Quiz beginnt bei null.
var SPEICHER = 'wmcQuiz26e';
var S = null;
try { S = JSON.parse(LS.get(SPEICHER) || 'null'); } catch (e) { S = null; }
if (!S || !Array.isArray(S.players) || typeof S.res !== 'object' || S.res === null) S = JSON.parse(JSON.stringify(DEF));
function save() { LS.set(SPEICHER, JSON.stringify(S)); }
function norm() {
  S.correct = S.players.map(function (_, j) { return (S.correct && S.correct[j]) || 0; });
  S.joker = S.players.map(function (_, j) { return !!(S.joker && S.joker[j]); });
}
norm();

var FLOW = [{kind: 'rules'}];
(function () {
  var lastP = null, pi = 0;
  Q.forEach(function (q, k) {
    if (q.p !== lastP) {
      if (lastP) FLOW.push({kind: 'moment', m: pi++});
      FLOW.push({kind: 'planet', p: q.p}); lastP = q.p;
    }
    FLOW.push({kind: 'q', k: k});
  });
  FLOW.push({kind: 'moment', m: pi});
  FLOW.push({kind: 'final'});
})();
if (typeof S.i !== 'number' || S.i < -1 || S.i > FLOW.length - 1) { S.i = -1; S.step = 0; }

function fmt(n) { return n.toLocaleString('de-DE'); }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function turn(k) {
  if (Q[k].t === 'live') return -1;
  var n = Q.slice(0, k).filter(function (q) { return q.t !== 'live'; }).length;
  return S.players.length ? n % S.players.length : -1;
}
function vals() { return Object.keys(S.res).map(function (k) { return S.res[k]; }); }
function toasts() { return vals().filter(function (r) { return r !== 'r'; }).length; }
function tank() { return vals().filter(function (r) { return r !== 'x'; }).length; }
function curPlayer() { var f = FLOW[S.i]; return (f && f.kind === 'q') ? turn(f.k) : -1; }

/* ---------- Icons (ein Satz, Strich 1,5) ---------- */
var ICON = {
  rakete: '<path d="M12 2.5c3 2.2 4.5 5.4 4.5 9v3.5h-9v-3.5c0-3.6 1.5-6.8 4.5-9z"/><circle cx="12" cy="9.5" r="1.6"/><path d="M7.5 13l-3 3.5 3 .5M16.5 13l3 3.5-3 .5M10 18v3M14 18v3"/>',
  ring: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  glas: '<path d="M8 3h8l-.6 6a3.4 3.4 0 0 1-6.8 0L8 3zM12 12.5V20M8.5 20h7"/>',
  joker: '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z"/>',
  mikro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  haken: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
};
function ic(n, px) {
  px = px || 18;
  return '<svg class="ic" width="' + px + '" height="' + px + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>';
}

/* ---------- DOM ---------- */
var root, main, where, ov, konf, prog, crewEl, bWeiter, bZurueck, bJoker, bStimme, bNeu;
var offen = false, ruhig = false;
try { ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

function crewBar() {
  if (!crewEl) return;
  var cur = curPlayer();
  var max = Math.max.apply(null, [0].concat(S.correct));
  var pct = Math.min(1, tank() / CREW_GOAL);
  crewEl.innerHTML = S.players.map(function (t, j) {
    return '<span class="q-chip' + (j === cur ? ' pilot' : '') + '"><span>' + esc(t) + '</span>' +
      (S.joker[j] ? '' : '<i class="q-jfrei" title="Claude-Joker noch frei"></i>') +
      '<b>' + S.correct[j] + (S.correct[j] === max && max > 0 ? '<span class="q-vorn" title="vorn"></span>' : '') + '</b></span>';
  }).join('') +
  '<span class="q-chip q-tankchip" title="Crew-Tank"><span>Crew-Tank</span><b>' + tank() + '/' + CREW_GOAL + '</b><span class="q-tank"><i style="transform:scaleX(' + pct + ')"></i></span></span>' +
  '<span class="q-chip" title="Crew-Toasts"><span>Toasts</span><b>' + toasts() + '</b></span>';
}

var flashT = null;
function flash(r) {
  var m = {
    r: ['rakete', '3 … 2 … 1 … Liftoff!', 'Der Pilot trinkt seinen Kurzen.'],
    c: ['ring', 'Rettungsmission geglückt!', 'Pilot und Retter stoßen an, die Crew trinkt mit. Der Tank füllt sich.'],
    x: ['glas', 'Houston, wir haben ein Problem!', 'Der Pilot steht auf: „2026 habe ich gelernt …“ Dann trinkt die ganze Crew.'],
    j: ['joker', 'Claude-Joker!', 'Frag einen Kollegen als deine KI. Entscheiden musst du selbst.']
  }[r];
  ov.innerHTML = '<div class="q-meldung">' + ic(m[0], 96) + '<h1>' + m[1] + '</h1><p class="q-sub">' + m[2] + '</p></div>';
  ov.classList.add('an'); clearTimeout(flashT);
  flashT = setTimeout(function () { ov.classList.remove('an'); }, 2600);
  if (r === 'r' || r === 'c') konfetti(0.35);
}
function konfetti(menge) {
  if (ruhig || !konf) return;
  var n = Math.round(90 * menge), h = '';
  for (var i = 0; i < n; i++) {
    var rot = Math.random() < 0.22;
    h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's;background:' + (rot ? '#F40E0E' : (Math.random() < 0.5 ? '#f5f3f0' : '#8a8682')) + ';width:' + (5 + Math.random() * 5).toFixed(0) + 'px"></i>';
  }
  konf.innerHTML = h;
  setTimeout(function () { konf.innerHTML = ''; }, 2600);
}

function mark(r) {
  var f = FLOW[S.i]; if (!f || f.kind !== 'q' || S.step !== 1) return false;
  var k = f.k, who = turn(k); if (who < 0) return false;
  var old = S.res[k]; if (old === 'r') S.correct[who]--;
  if (old === r) { delete S.res[k]; }
  else { S.res[k] = r; if (r === 'r') S.correct[who]++; flash(r); }
  save(); render(); return true;
}
function joker() {
  var w = curPlayer(); if (w < 0) return false;
  S.joker[w] = !S.joker[w]; save(); crewBar(); ctlUpdate(); melde();
  if (S.joker[w]) flash('j');
  return true;
}

/* ---------- Timer und Ton ---------- */
var AC = null, tick = null;
function beep(f, d, v) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    var o = AC.createOscillator(), g = AC.createGain();
    o.frequency.value = f; g.gain.value = v || 0.06; o.connect(g); g.connect(AC.destination);
    o.start(); o.stop(AC.currentTime + (d || 0.08));
  } catch (e) {}
}
function stopTimer() { clearInterval(tick); tick = null; }
function startTimer() {
  stopTimer(); var el = document.getElementById('q-tm'); if (!el) return; var left = TIMER;
  function draw() { el.querySelector('b').textContent = left; el.style.setProperty('--p', (left / TIMER * 360) + 'deg'); el.classList.toggle('heiss', left <= 5); }
  draw();
  tick = setInterval(function () {
    left--;
    if (left <= 5 && left > 0) beep(880, 0.07);
    if (left <= 0) { stopTimer(); beep(220, 0.5, 0.1); el.querySelector('b').textContent = 'Zeit!'; el.style.setProperty('--p', '0deg'); el.classList.add('heiss'); return; }
    draw();
  }, 1000);
}

/* ---------- Ansichten ---------- */
function szene(h) { main.innerHTML = '<div class="q-szene">' + h + '</div>'; main.scrollTop = 0; }

function render() {
  if (!root) return;
  setTimeout(ctlUpdate, 0);
  stopTimer(); setTimeout(sayStep, 350);
  var pos = S.i;
  prog.style.transform = 'scaleX(' + (pos < 0 ? 0 : (pos + 1) / FLOW.length) + ')';
  crewBar();
  var f = FLOW[pos];
  root.dataset.station = pos; root.dataset.typ = pos < 0 ? 'start' : f.kind; root.dataset.schritt = S.step;
  if (pos < 0) start();
  else if (f.kind === 'rules') rules();
  else if (f.kind === 'planet') planet(f.p);
  else if (f.kind === 'moment') moment(f.m);
  else if (f.kind === 'final') finale();
  else question(f.k);
  if (window.WAMOCON_BUEHNE && window.WAMOCON_BUEHNE.kugelnNeu) window.WAMOCON_BUEHNE.kugelnNeu();
  melde();
}
function start() {
  where.textContent = 'Weihnachtsfeier · 18.12.2026';
  szene('<div class="q-kicker">WAMOCON Quiz 2026</div><h1>Mission 2026:<br>Flug durch das WAMOCON-Universum</h1>' +
    '<p class="q-sub">Sechs Planeten, ' + Q.length + ' Fragen, sechs Crew-Momente und ein gemeinsames Ziel. Gebaut mit Claude, wie fast alles in diesem Jahr.</p>' +
    '<label class="q-label" for="q-pl">Crew im Uhrzeigersinn, durch Komma getrennt:</label>' +
    '<input id="q-pl" class="q-feld" value="' + esc(S.players.join(', ')) + '" autocomplete="off" spellcheck="false">' +
    '<p class="q-hilfe">Alles über die Knöpfe oben und unten, oder per Tastatur: <kbd>→</kbd> / <kbd>Leertaste</kbd> Countdown und Auflösung, dann weiter · <kbd>←</kbd> zurück · <kbd>K</kbd> Pilot richtig · <kbd>C</kbd> Crew rettet · <kbd>A</kbd> keiner richtig · <kbd>J</kbd> Claude-Joker · <kbd>S</kbd> Sprachausgabe an/aus · <kbd>F</kbd> Vollbild · <kbd>R</kbd> zweimal Neustart · <kbd>Esc</kbd> schließen</p>');
  var pl = document.getElementById('q-pl');
  pl.oninput = function () { setCrew(pl.value, true); };
}
function setCrew(wert, still) {
  var liste = Array.isArray(wert) ? wert : String(wert).split(',');
  S.players = liste.map(function (x) { return String(x).trim(); }).filter(Boolean);
  if (!S.players.length) S.players = ['Pilot 1'];
  S.correct = []; S.joker = []; S.res = {}; norm(); save(); crewBar();
  if (!still) render(); else melde();
}
function rules() {
  where.textContent = 'Die Crew-Regeln';
  szene('<div class="q-kicker">Vor dem Start</div><h1>Die Crew-Regeln</h1><ol class="q-regeln">' +
    REGELN.map(function (r, j) { return '<li><span class="n">' + (j + 1) + '</span><span>' + r + '</span></li>'; }).join('') + '</ol>');
}
function planet(p) {
  var P = PLANETS[p]; var qs = Q.filter(function (q) { return q.p === p; }).length;
  var n = PKEYS.indexOf(p) + 1;
  where.textContent = 'Planet ' + n + ' von ' + PKEYS.length;
  szene('<div class="q-planet"><canvas class="kugel" width="640" height="640" data-planet="' + (n - 1) + '" data-akzent="1" aria-hidden="true"></canvas>' +
    '<div><div class="q-kicker">Anflug auf Planet ' + n + '</div><h1>' + esc(P.name) + '</h1><p class="q-sub">' + esc(P.text) + '</p>' +
    '<p class="q-liste">' + qs + ' Fragen' + (n === 6 ? ' · Letzter Planet, jetzt zählt jeder Treffer für den Tank!' : '') + '</p></div></div>');
}
function moment(m) {
  var M = MOMENTS[m]; where.textContent = 'Crew-Moment';
  szene('<div class="q-mitte"><div class="q-kicker">Crew-Moment · ' + M.t + '</div><h1>' + M.q + '</h1><p class="q-sub">' + M.h + '</p>' +
    '<p class="q-liste">Crew-Tank: ' + tank() + ' von ' + CREW_GOAL + ' ' + (tank() >= CREW_GOAL ? '· Mission schon gesichert!' : '· noch ' + (CREW_GOAL - tank()) + ' bis zum Ziel') + '</p></div>');
}
function question(k) {
  var q = Q[k]; var P = PLANETS[q.p]; where.textContent = P.name + ' · Frage ' + (k + 1) + ' von ' + Q.length;
  var st = S.step, body = '', sortenHtml = '';
  if (q.t === 'mc') {
    body = '<div class="q-opts">' + q.o.map(function (o, j) { return '<div class="q-opt ' + (st ? (j === q.a ? 'richtig' : 'falsch') : '') + '"><span class="l">' + L[j] + '</span><span>' + esc(o) + '</span></div>'; }).join('') + '</div>';
  } else if (q.t === 'est') {
    body = '<div class="q-gross' + (st ? '' : ' verdeckt') + '" id="q-num">0<small>' + q.u + '</small></div>';
  } else if (q.t === 'rank') {
    var max = q.r[0][1]; var shuffled = [2, 0, 3, 1].map(function (j) { return q.r[j][0]; });
    body = st ? '<div class="q-rang">' + q.r.map(function (r, j) { return '<div class="q-reihe" data-j="' + j + '"><span class="n">' + (j + 1) + '.</span><span class="nm">' + esc(r[0]) + '</span><span class="bar"><i data-w="' + Math.max(0.03, r[1] / max).toFixed(3) + '"></i></span><span class="v">' + fmt(r[1]) + '</span></div>'; }).join('') + '</div>'
      : '<div class="q-opts">' + shuffled.map(function (o, j) { return '<div class="q-opt"><span class="l">' + L[j] + '</span><span>' + esc(o) + '</span></div>'; }).join('') + '</div>';
    if (st && q.alle) sortenHtml = '<div class="q-sorten"><p class="mono">Alle Sorten · Gesamtzähler 2025 und 2026</p><ul>' + q.alle.map(function (a) { return '<li><span>' + esc(a[0]) + '</span><b>' + fmt(a[1]) + '</b></li>'; }).join('') + '</ul></div>';
  } else if (q.t === 'live') {
    body = '<div class="q-live">' + ic('mikro', 28) + '<span>Live-Frage für die ganze Crew</span></div>';
  }
  var who = turn(k), name = who >= 0 ? S.players[who] : '';
  var label = {mc: 'Multiple Choice', est: 'Schätzfrage · Präzisionslandung', rank: 'Reihenfolge', live: 'Live-Runde'}[q.t];
  var r = S.res[k];
  function B(id, icon, txt, key) {
    return '<button type="button" class="q-w q-vb" data-r="' + id + '" data-wais="wertung-' + id + '" aria-pressed="' + (r === id ? 'true' : 'false') + '"' + (r && r !== id ? ' data-matt="1"' : '') + '>' + ic(icon) + '<span>' + txt + '</span><kbd>' + key + '</kbd></button>';
  }
  var verdict = (st && who >= 0) ? '<div class="q-urteil">' + B('r', 'rakete', esc(name) + ' richtig', 'K') + B('c', 'ring', 'Crew rettet', 'C') + B('x', 'glas', 'Keiner richtig', 'A') + '</div>' : '';
  var timer = (!st && q.t !== 'live') ? '<div class="q-timer" id="q-tm" role="timer" aria-label="Zeit in Sekunden"><b>' + TIMER + '</b></div>' : '';
  // Zusatz in Klammern (z. B. „Gesamtzähler 2025 und 2026“) steht als eigene Zeile unter der Frage
  var teile = q.q.match(/^(.*?)\s*\(([^()]+)\)([.?!]?)$/);
  var kopf = '<h2>' + esc(teile ? teile[1] + teile[3] : q.q) + '</h2>' + (teile ? '<p class="q-notiz">' + esc(teile[2]) + '</p>' : '');
  var nach = '<p class="q-antwort' + (st ? ' da' : '') + '">' + q.x + '</p>' + verdict;
  if (sortenHtml) { body = '<div class="q-zwei"><div>' + body + nach + '</div>' + sortenHtml + '</div>'; nach = ''; }
  szene(timer + '<div class="q-kicker"><span>Frage ' + (k + 1) + ' · ' + label + '</span>' + (name ? '<span class="q-pilot">Pilot: ' + esc(name) + '</span>' : '') + '</div>' + kopf + body + nach);
  Array.prototype.forEach.call(main.querySelectorAll('.q-vb'), function (b) { b.onclick = function (e) { e.currentTarget.blur(); mark(b.dataset.r); }; });
  if (!st && q.t !== 'live') startTimer();
  if (st && q.t === 'est') countUp(document.getElementById('q-num'), q.v, q.u);
  var sorten = main.querySelector('.q-sorten');
  if (sorten) setTimeout(function () { sorten.classList.add('da'); }, ruhig ? 0 : 3300);
  if (st && q.t === 'rank') Array.prototype.forEach.call(main.querySelectorAll('.q-reihe'), function (row, j) {
    setTimeout(function () { row.classList.add('da'); var b = row.querySelector('.bar i'); b.style.transform = 'scaleX(' + b.dataset.w + ')'; }, ruhig ? 0 : 400 + (3 - j) * 700);
  });
}
function countUp(el, v, u) {
  if (!el) return;
  if (ruhig) { el.innerHTML = fmt(v) + '<small>' + u + '</small>'; return; }
  var t0 = performance.now(), d = 2200;
  (function f(t) {
    var p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3);
    el.innerHTML = fmt(Math.round(v * e)) + '<small>' + u + '</small>';
    if (p < 1) requestAnimationFrame(f);
  })(t0);
}
function rangliste() {
  return S.players.map(function (t, j) { return {t: t, s: S.correct[j]}; }).sort(function (a, b) { return b.s - a.s; });
}
function finale() {
  where.textContent = 'Landung';
  var order = rangliste();
  var max = Math.max(1, order[0].s); var top = [order[1], order[0], order[2]].filter(Boolean);
  var ok = tank() >= CREW_GOAL;
  szene('<div class="q-mitte"><div class="q-kicker">' + (ok ? 'Crew-Ziel erreicht: ' + tank() + ' von ' + CREW_GOAL : 'Crew-Tank: ' + tank() + ' von ' + CREW_GOAL + '. Knapp! 2027 holen wir es.') + '</div><h1>Frohe Weihnachten, WAMOCON!</h1>' +
    '<div class="q-podium">' + top.map(function (o) {
      var pl = order.indexOf(o) + 1;
      return '<div class="q-pod' + (pl === 1 ? ' erster' : '') + '"><div class="nm">' + (pl === 1 ? '<span class="q-cmd">Commander 2027</span>' : '') + esc(o.t) + '</div><div class="pt">' + o.s + ' richtig</div><div class="q-blk" data-h="' + (8 + o.s / max * (pl === 1 ? 26 : 18)).toFixed(1) + 'vh">' + pl + '</div></div>';
    }).join('') + '</div><p class="q-sub">Alle nach vorn: Crew-Foto! Gemeinsam in ein starkes 2027.</p></div>');
  setTimeout(function () { Array.prototype.forEach.call(main.querySelectorAll('.q-blk'), function (b) { b.style.height = b.dataset.h; }); }, 100);
  konfetti(1);
}

/* ---------- Sprachausgabe (Taste S) ---------- */
var VOICE = LS.get('wmcVoice') === '1';
function pickVoice() {
  if (!window.speechSynthesis) return null;
  var v = speechSynthesis.getVoices().filter(function (x) { return x.lang && x.lang.indexOf('de') === 0; });
  return v.filter(function (x) { return /Natural|Online/i.test(x.name); })[0] || v.filter(function (x) { return /Katja|Conrad|Hedda|Google/i.test(x.name); })[0] || v[0];
}
function say(t) {
  if (!VOICE || !window.speechSynthesis || !offen) return;
  try {
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t.replace(/<[^>]+>/g, ''));
    u.lang = 'de-DE'; var v = pickVoice(); if (v) u.voice = v; u.rate = 1.02; speechSynthesis.speak(u);
  } catch (e) {}
}
var lastSaid = '';
function sayStep() {
  var f = FLOW[S.i]; if (!f) return; var key = S.i + '/' + S.step; if (key === lastSaid) return; lastSaid = key;
  if (f.kind === 'planet') { var P = PLANETS[f.p]; say('Anflug auf ' + P.name + '. ' + P.text + '.'); }
  else if (f.kind === 'moment') { say('Crew-Moment. ' + MOMENTS[f.m].q); }
  else if (f.kind === 'final') { say('Mission erfüllt. Frohe Weihnachten, WAMOCON!'); }
  else if (f.kind === 'q') {
    var q = Q[f.k], w = turn(f.k);
    if (S.step === 0) say((w >= 0 ? S.players[w] + ', du bist Pilot. ' : 'Live-Frage für alle. ') + q.q + ' ' + (q.t === 'mc' ? q.o.map(function (o, j) { return L[j] + ': ' + o; }).join('. ') : ''));
    else say(q.x);
  }
}
function stimme() {
  VOICE = !VOICE; LS.set('wmcVoice', VOICE ? '1' : '0');
  if (!VOICE && window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} }
  lastSaid = ''; ctlUpdate(); if (VOICE) sayStep(); melde();
}

/* ---------- Ablauf ---------- */
var busy = false;
function next() {
  if (busy) return false;
  var f = FLOW[S.i];
  if (S.i >= 0 && f.kind === 'q' && S.step === 0) {
    stopTimer();
    if (ruhig) { S.step = 1; save(); render(); return true; }
    busy = true; var n = 3;
    var show = function () { ov.innerHTML = '<div class="q-cd">' + n + '</div>'; ov.classList.add('an'); beep(n ? 440 : 880, 0.12, 0.08); };
    show();
    var iv = setInterval(function () {
      n--;
      if (n > 0) { show(); }
      else { clearInterval(iv); ov.classList.remove('an'); busy = false; S.step = 1; save(); render(); }
    }, 550);
    return true;
  }
  if (S.i < FLOW.length - 1) { S.i++; S.step = 0; }
  else { schliessen(); return true; }
  save(); render(); return true;
}
function prev() {
  if (busy) return false;
  if (S.i >= 0 && FLOW[S.i].kind === 'q' && S.step === 1) { S.step = 0; }
  else if (S.i > -1) { S.i--; S.step = (S.i >= 0 && FLOW[S.i].kind === 'q') ? 1 : 0; }
  save(); render(); return true;
}
function gehe(n) {
  n = parseInt(n, 10);
  if (isNaN(n) || n < -1 || n > FLOW.length - 1 || busy) return false;
  S.i = n; S.step = 0; save(); render(); return true;
}
function neustart() {
  var crew = S.players.slice();
  S = JSON.parse(JSON.stringify(DEF)); S.players = crew; norm(); save(); lastSaid = ''; render(); return true;
}
var rArm = 0;
function resetKlick() {
  var jetzt = Date.now();
  if (jetzt - rArm < 3000) { rArm = 0; bNeu.querySelector('span').textContent = 'Neustart'; neustart(); }
  else { rArm = jetzt; bNeu.querySelector('span').textContent = 'Wirklich? Noch einmal'; setTimeout(function () { if (rArm && Date.now() - rArm >= 3000) { rArm = 0; bNeu.querySelector('span').textContent = 'Neustart'; } }, 3100); }
}
function vollbild() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (root.requestFullscreen) root.requestFullscreen();
  } catch (e) {}
}
function ctlUpdate() {
  if (!root) return;
  var f = FLOW[S.i];
  var t = 'Weiter';
  if (S.i < 0) t = 'Start';
  else if (f.kind === 'q' && S.step === 0) t = 'Auflösen';
  else if (S.i === FLOW.length - 1) t = 'Ende';
  bWeiter.querySelector('.t').textContent = t;
  bZurueck.disabled = S.i < 0;
  var w = curPlayer();
  bJoker.disabled = w < 0;
  bJoker.setAttribute('aria-pressed', (w >= 0 && S.joker[w]) ? 'true' : 'false');
  bJoker.querySelector('span').textContent = w >= 0 && S.joker[w] ? 'Joker gesetzt' : 'Joker';
  bStimme.setAttribute('aria-pressed', VOICE ? 'true' : 'false');
}

function oeffnen() {
  if (!root || offen) return false;
  offen = true; root.hidden = false; document.documentElement.classList.add('quiz-offen');
  lastSaid = ''; render();
  setTimeout(function () { try { bWeiter.focus({preventScroll: true}); bWeiter.blur(); } catch (e) {} }, 0);
  melde(); return true;
}
function schliessen() {
  if (!root || !offen) return false;
  offen = false; stopTimer(); root.hidden = true; document.documentElement.classList.remove('quiz-offen');
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  melde(); return true;
}

/* ---------- Schnittstelle für den Orchestrator (WAIS) ---------- */
function zustand() {
  var f = S.i >= 0 ? FLOW[S.i] : null;
  var q = f && f.kind === 'q' ? Q[f.k] : null;
  var w = curPlayer();
  var gelandet = S.i === FLOW.length - 1;
  var order = rangliste();
  return {
    offen: offen,
    station: S.i,
    stationen: FLOW.length,
    typ: S.i < 0 ? 'start' : ({rules: 'regeln', planet: 'planet', moment: 'crew-moment', final: 'landung', q: 'frage'}[f.kind]),
    schritt: S.step,
    aufgeloest: !!(q && S.step === 1),
    planet: f && (f.kind === 'planet' ? PKEYS.indexOf(f.p) : (q ? PKEYS.indexOf(q.p) : -1)),
    frage: q ? {nummer: f.k + 1, von: Q.length, art: q.t, text: q.q, optionen: q.o ? q.o.slice() : null, wertung: S.res[f.k] || null} : null,
    pilot: w >= 0 ? S.players[w] : null,
    crew: S.players.map(function (t, j) { return {name: t, punkte: S.correct[j], jokerGesetzt: !!S.joker[j]}; }),
    tank: tank(),
    ziel: CREW_GOAL,
    toasts: toasts(),
    stimme: VOICE,
    gelandet: gelandet,
    commander: gelandet && order.length ? order[0].t : null
  };
}
var hoerer = [];
function melde() {
  var z = zustand();
  hoerer.forEach(function (fn) { try { fn(z); } catch (e) {} });
  try { window.dispatchEvent(new CustomEvent('wamocon:zustand', {detail: z})); } catch (e) {}
}
var BEFEHLE = {
  oeffnen: oeffnen, open: oeffnen,
  schliessen: schliessen, close: schliessen,
  weiter: next, next: next,
  zurueck: prev, prev: prev,
  wertung: function (w) { var m = {pilot: 'r', crew: 'c', keiner: 'x', r: 'r', c: 'c', x: 'x'}[String(w)]; return m ? mark(m) : false; },
  joker: joker,
  stimme: function () { stimme(); return true; },
  vollbild: function () { vollbild(); return true; },
  neustart: neustart, reset: neustart,
  gehe: gehe,
  crew: function (w) { if (w == null) return false; setCrew(w, false); return true; }
};
function befehl(name, wert) {
  var fn = BEFEHLE[String(name)];
  if (!fn) return {ok: false, fehler: 'unbekannter Befehl', befehl: String(name), zustand: zustand()};
  var ok = fn(wert) !== false;
  return ok ? {ok: true, zustand: zustand()} : {ok: false, fehler: 'Befehl hier nicht möglich', befehl: String(name), zustand: zustand()};
}
window.WAMOCON_QUIZ = {
  version: '1.0',
  befehle: Object.keys(BEFEHLE),
  befehl: befehl,
  zustand: zustand,
  abonnieren: function (fn) { hoerer.push(fn); return function () { hoerer = hoerer.filter(function (h) { return h !== fn; }); }; },
  daten: {
    fragen: Q.length, ziel: CREW_GOAL, sekunden: TIMER, stationen: FLOW.length,
    regeln: REGELN.slice(),
    planeten: PKEYS.map(function (k) { return {name: PLANETS[k].name, text: PLANETS[k].text, fragen: Q.filter(function (q) { return q.p === k; }).length}; }),
    zahlen: [
      {v: Q[1].v, vor: '', was: 'Systeme auf wamocon.com/systeme'},
      {v: Q[4].v, vor: 'rund ', was: 'Repositories, gebaut mit KI als Teammitglied'},
      {v: Q[10].v, vor: '', was: 'Personen mit ISTQB CTFL 4.0'},
      {v: Q[18].v, vor: '', was: 'Tassen aus der Kaffeemaschine, nur 2026'},
      {v: Q[26].v, vor: 'rund ', was: 'Personentage extern in Projekten'},
      {v: Q[21].v, vor: '', was: 'Instagram-Klicks in einer Woche'}
    ]
  }
};
window.addEventListener('wamocon:befehl', function (e) {
  var d = e.detail || {}; var antwort = befehl(d.befehl, d.wert);
  try { window.dispatchEvent(new CustomEvent('wamocon:antwort', {detail: antwort})); } catch (err) {}
});

/* ---------- Start ---------- */
function init() {
  root = document.getElementById('quiz'); if (!root) return;
  main = document.getElementById('q-main'); where = document.getElementById('q-wo'); ov = document.getElementById('q-ov');
  konf = document.getElementById('q-konf'); prog = document.getElementById('q-prog'); crewEl = document.getElementById('q-crew');
  bWeiter = document.getElementById('q-wei'); bZurueck = document.getElementById('q-zur'); bJoker = document.getElementById('q-joker');
  bStimme = document.getElementById('q-stimme'); bNeu = document.getElementById('q-neu');
  bWeiter.onclick = function () { bWeiter.blur(); next(); };
  bZurueck.onclick = function () { bZurueck.blur(); prev(); };
  bJoker.onclick = function () { bJoker.blur(); joker(); };
  bStimme.onclick = function () { bStimme.blur(); stimme(); };
  bNeu.onclick = function () { bNeu.blur(); resetKlick(); };
  document.getElementById('q-voll').onclick = function (e) { e.currentTarget.blur(); vollbild(); };
  document.getElementById('q-zu').onclick = function () { schliessen(); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-start]'), function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); oeffnen(); });
  });
  var rTaste = 0;
  document.addEventListener('keydown', function (e) {
    if (!offen) return;
    var ziel = e.target;
    if (ziel && ziel.tagName === 'INPUT') { if (e.key === 'Escape') ziel.blur(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (!document.fullscreenElement) schliessen(); return; }
    if (e.key === 'Tab') return;
    if ((e.key === ' ' || e.key === 'Enter') && ziel && ziel.tagName === 'BUTTON') return;
    var k = e.key.toLowerCase();
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].indexOf(e.key) >= 0) { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
    else if (k === 'k') mark('r');
    else if (k === 'c') mark('c');
    else if (k === 'a') mark('x');
    else if (k === 'j') joker();
    else if (k === 's') stimme();
    else if (k === 'f') vollbild();
    else if (k === 'r') { var jetzt = Date.now(); if (jetzt - rTaste < 3000) { rTaste = 0; neustart(); } else rTaste = jetzt; }
  });
  melde();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
