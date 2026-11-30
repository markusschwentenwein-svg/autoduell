#!/usr/bin/env node
/* werkzeuge/land-einfuegen.cjs
 *
 * Fügt ein neues Land in site/index.html ein — in alle Tabellen, die
 * die Seite pro Land braucht. Die Beschreibung des Landes steht in
 * werkzeuge/laender/XX.json, die Steuerfunktion in werkzeuge/laender/XX.js.
 *
 * Aufruf:  node werkzeuge/land-einfuegen.cjs CZ
 *
 * Danach immer:
 *   node werkzeuge/laender-texte.cjs      (Aufzählungen, Länderzahl, JSON-LD)
 *   node werkzeuge/pruefen.cjs            (alles prüfen)
 *
 * Das Werkzeug fügt nur ein. Existiert der Ländercode bereits, bricht es ab —
 * Korrekturen an bestehenden Ländern werden von Hand gemacht.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const code = (process.argv[2] || '').toUpperCase();
if (!/^[A-Z]{2}$/.test(code)) { console.error('Aufruf: node werkzeuge/land-einfuegen.cjs XX'); process.exit(2); }

const ORDNER = path.join(__dirname, 'laender');
const DATEI = path.join(__dirname, '..', 'site', 'index.html');
const spec = JSON.parse(fs.readFileSync(path.join(ORDNER, code + '.json'), 'utf8'));
const steuer = fs.readFileSync(path.join(ORDNER, code + '.js'), 'utf8').trim();
let html = fs.readFileSync(DATEI, 'utf8');

function stopp(t) { console.error('✗ ' + t); process.exit(1); }
/* JSON als JavaScript-Literal: Schlüssel ohne Anführungszeichen, Werte in
   doppelten Anführungszeichen — so stören Apostrophe in Texten nicht. */
const js = v => JSON.stringify(v).replace(/"([A-Za-z_][A-Za-z0-9_]*)":/g, '$1:');

/* ── Vorprüfung ───────────────────────────────────────────────────── */
function objektText(name) {
  const start = html.indexOf('const ' + name + ' = {');
  if (start < 0) stopp(name + ' nicht gefunden');
  let tiefe = 0, i = html.indexOf('{', start);
  for (; i < html.length; i++) {
    if (html[i] === '{') tiefe++;
    else if (html[i] === '}' && --tiefe === 0) break;
  }
  return { start, ende: i };   // ende zeigt auf die schließende Klammer
}
const LAENDER = new Function('return ' + html.slice(html.indexOf('{', objektText('LAENDER').start), objektText('LAENDER').ende + 1))();
if (LAENDER[code]) stopp(code + ' ist bereits eingetragen');
const bestehend = Object.keys(LAENDER);

for (const feld of ['laender', 'energy', 'ins_base', 'zentrum', 'maut', 'kennzeichen', 'landworte',
                    'landsprache', 'entfernung', 'steuerfunktion', 'uebersetzungen', 'quellen'])
  if (!(feld in spec)) stopp('Feld „' + feld + '" fehlt in ' + code + '.json');
const fehlendeStrecken = bestehend.filter(c => !(c in spec.entfernung));
if (fehlendeStrecken.length) stopp('Entfernung fehlt zu: ' + fehlendeStrecken.join(', '));
if (!steuer.includes('function ' + spec.steuerfunktion + '(')) stopp('Steuerfunktion ' + spec.steuerfunktion + ' nicht in ' + code + '.js');
try { new Function(steuer); } catch (e) { stopp('Syntaxfehler in ' + code + '.js: ' + e.message); }
const LANGS = (html.match(/const LANGS = \{([\s\S]*?)\};/) || [])[1] || '';
const sprachen = [...LANGS.matchAll(/(\w+)\s*:/g)].map(m => m[1]).filter(l => l !== 'de');
for (const [de, tr] of Object.entries(spec.uebersetzungen)) {
  const fehlt = sprachen.filter(l => !tr[l]);
  if (fehlt.length) stopp('Übersetzung „' + de.slice(0, 40) + '" fehlt für ' + fehlt.join(', '));
}

/* ── Einfügen in Objekte ──────────────────────────────────────────── */
function anhaengen(name, eintrag) {
  const { ende } = objektText(name);
  let vor = html.slice(0, ende).replace(/[\s,]*$/, '');
  html = vor + ',\n  ' + eintrag + '\n' + html.slice(ende);
}
anhaengen('LAENDER', code + ':' + js(spec.laender));
anhaengen('ENERGY', code + ':' + js(spec.energy));
anhaengen('INS_BASE', code + ':' + js(spec.ins_base));
anhaengen('ZENTRUM', code + ':' + JSON.stringify(spec.zentrum));
anhaengen('MAUT', code + ':' + spec.maut);
anhaengen('KENNZEICHEN', code + ':' + spec.kennzeichen);
anhaengen('LANDWORTE', code + ':' + js(spec.landworte));
anhaengen('LANDSPRACHE', code + ':' + JSON.stringify(spec.landsprache));
anhaengen('TAXFN', code + ':' + spec.steuerfunktion);
anhaengen('ENTFERNUNG', bestehend.map(c => "'" + c + '|' + code + "':" + spec.entfernung[c]).join(', '));
if (spec.versicherer && spec.versicherer.length)
  anhaengen('VERSICHERER', code + ': [\n' + spec.versicherer.map(v => '    ' + js(v)).join(',\n') + ',\n  ]');

/* ── Steuerfunktion vor der Zuordnungstabelle einfügen ───────────── */
const taxfn = html.indexOf('const TAXFN = {');
html = html.slice(0, taxfn)
  + '/* ── ' + spec.laender.n + ' (' + code + ') — Stand ' + spec.stand + '\n'
  + spec.quellen.map(q => '   Quelle: ' + q).join('\n') + ' */\n'
  + steuer + '\n\n' + html.slice(taxfn);

/* ── Übersetzungen ────────────────────────────────────────────────── */
const esc = t => t.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
for (const L of sprachen) {
  const zeilen = Object.entries(spec.uebersetzungen)
    .map(([de, tr]) => "\n'" + esc(de) + "':'" + esc(tr[L]) + "',").join('');
  let marke = 'DICT.' + L + ' = {', i = html.indexOf(marke);
  if (i < 0) { marke = '\n' + L + ':{'; i = html.indexOf(marke); }
  if (i < 0) stopp('Wörterbuch ' + L + ' nicht gefunden');
  i += marke.length;
  html = html.slice(0, i) + zeilen + html.slice(i);
}

/* Die Funktion selbst darf nichts kaputt machen */
const skript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])
  .reduce((a, b) => (b.length > a.length ? b : a), '');
try { new Function(skript); } catch (e) { stopp('Nach dem Einfügen ungültig: ' + e.message); }

fs.writeFileSync(DATEI, html);
console.log('✓ ' + spec.laender.n + ' (' + code + ') eingefügt · ' + Object.keys(spec.uebersetzungen).length
  + ' Begriffe übersetzt · ' + bestehend.length + ' Strecken');
