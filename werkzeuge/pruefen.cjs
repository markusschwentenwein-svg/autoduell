#!/usr/bin/env node
/* werkzeuge/pruefen.cjs — Prüfung vor jedem Commit
 *
 * Prüft die Seite statisch (Syntax, Wörterbücher, Ländertabellen,
 * strukturierte Daten, Sitemap, Funktionen) und im Browser (Laden ohne
 * Fehler, jeder Steuerrechner mit Musterfahrzeugen, jede Überführung).
 *
 * Aufruf:  node werkzeuge/pruefen.cjs
 * Browser: nutzt playwright oder playwright-core, falls installiert, und
 *          Chromium unter /opt/pw-browsers/chromium. Ohne Browser bricht
 *          die Prüfung ab — sie gilt dann als nicht bestanden.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const WURZEL = path.join(__dirname, '..');
const SITE = path.join(WURZEL, 'site');
const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');

const fehler = [], hinweise = [];
const ok = t => console.log('  ✓ ' + t);
const fehl = t => { fehler.push(t); console.log('  ✗ ' + t); };
const hinweis = t => { hinweise.push(t); console.log('  ! ' + t); };

/* ── 1. Skript ────────────────────────────────────────────────────── */
console.log('\nSkript');
const skripte = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const code = skripte.reduce((a, b) => (b.length > a.length ? b : a), '');
try { new Function(code); ok('Hauptskript ist syntaktisch gültig (' + Math.round(code.length / 1024) + ' KB)'); }
catch (e) { fehl('Syntaxfehler im Hauptskript: ' + e.message); }

function objekt(name) {
  const start = code.indexOf('const ' + name + ' = {');
  if (start < 0) return null;
  let tiefe = 0, i = code.indexOf('{', start);
  for (; i < code.length; i++) {
    if (code[i] === '{') tiefe++;
    else if (code[i] === '}' && --tiefe === 0) break;
  }
  try { return new Function('return ' + code.slice(code.indexOf('{', start), i + 1))(); }
  catch (e) { return undefined; }
}

/* ── 2. Wörterbücher ──────────────────────────────────────────────── */
console.log('\nWörterbücher');
let DICT;
try {
  DICT = new Function(code.slice(code.indexOf('const DICT = {'), code.indexOf('const LANGS = {')) + ';return DICT;')();
  const basis = Object.keys(DICT.en);
  for (const L of Object.keys(DICT)) {
    const luecken = basis.filter(k => !(k in DICT[L]));
    if (luecken.length) fehl(L + ': ' + luecken.length + ' Begriffe fehlen, z. B. „' + luecken[0].slice(0, 50) + '"');
  }
  if (!fehler.some(f => f.includes('Begriffe fehlen'))) ok(Object.keys(DICT).length + ' Sprachen, je ' + basis.length + ' Begriffe, keine Lücke');
} catch (e) { fehl('Wörterbücher nicht lesbar: ' + e.message); }

/* ── 3. Ländertabellen ────────────────────────────────────────────── */
console.log('\nLänder');
const LAENDER = objekt('LAENDER');
const codes = Object.keys(LAENDER || {});
ok(codes.length + ' Länder: ' + codes.join(' '));

const TABELLEN = ['ENERGY', 'INS_BASE', 'ZENTRUM', 'MAUT', 'KENNZEICHEN', 'LANDWORTE'];
for (const t of TABELLEN) {
  const o = objekt(t);
  if (!o) { fehl('Tabelle ' + t + ' nicht gefunden'); continue; }
  const fehlt = codes.filter(c => !(c in o));
  if (fehlt.length) fehl(t + ': es fehlen ' + fehlt.join(', '));
  else ok(t + ' vollständig');
}
/* Versichererliste ist freiwillig: fehlt sie, blendet die Seite den Kasten aus. */
const VERS = objekt('VERSICHERER') || {};
const versFehlt = codes.filter(c => !(c in VERS));
if (versFehlt.length) hinweis('VERSICHERER ohne Eintrag (Kasten wird ausgeblendet): ' + versFehlt.join(', '));
else ok('VERSICHERER vollständig');
const TAXFN_TEXT = (code.match(/const TAXFN = \{([\s\S]*?)\};/) || [])[1] || '';
const taxfnFehlt = codes.filter(c => !new RegExp('\\b' + c + '\\s*:').test(TAXFN_TEXT));
if (taxfnFehlt.length) fehl('TAXFN: es fehlen ' + taxfnFehlt.join(', ')); else ok('TAXFN vollständig');

const LANDSPRACHE_TEXT = (code.match(/const LANDSPRACHE = \{([\s\S]*?)\};/) || [])[1] || '';
const lsFehlt = codes.filter(c => !new RegExp('\\b' + c + '\\s*:').test(LANDSPRACHE_TEXT));
if (lsFehlt.length) fehl('LANDSPRACHE: es fehlen ' + lsFehlt.join(', ')); else ok('LANDSPRACHE vollständig');

const WAEHRUNGEN = objekt('WAEHRUNGEN') || {};
const wkurs = (code.match(/WKURS = \{([^}]*)\}/) || [])[1] || '';
for (const c of codes) {
  const w = LAENDER[c].waehr;
  if (!WAEHRUNGEN[w]) fehl(c + ': Währung ' + w + ' fehlt in WAEHRUNGEN');
  if (!new RegExp('\\b' + w + '\\s*:').test(wkurs)) fehl(c + ': Währung ' + w + ' fehlt in WKURS');
  for (const feld of ['n', 'f', 'eu', 'waehr', 'ust', 'zul', 'stufe'])
    if (!(feld in LAENDER[c])) fehl(c + ': Feld „' + feld + '" fehlt in LAENDER');
  if (!['voll', 'import'].includes(LAENDER[c].stufe)) fehl(c + ': stufe muss „voll" oder „import" sein');
}

const ENTFERNUNG = objekt('ENTFERNUNG') || {};
const fehlendeStrecken = [];
for (let i = 0; i < codes.length; i++)
  for (let j = i + 1; j < codes.length; j++) {
    const a = codes[i], b = codes[j];
    if (!(a + '|' + b in ENTFERNUNG) && !(b + '|' + a in ENTFERNUNG)) fehlendeStrecken.push(a + '|' + b);
  }
if (fehlendeStrecken.length) fehl('ENTFERNUNG: ' + fehlendeStrecken.length + ' Strecken fehlen, z. B. ' + fehlendeStrecken.slice(0, 6).join(' '));
else ok('ENTFERNUNG: alle ' + (codes.length * (codes.length - 1) / 2) + ' Strecken hinterlegt');

/* ── 4. Erzeugte Texte aktuell? ───────────────────────────────────── */
console.log('\nErzeugte Texte');
const zahl = (html.match(/<!--auto:laenderzahl-->(\d+)<!--\/auto:laenderzahl-->/) || [])[1];
if (+zahl !== codes.length) fehl('Länderzahl im Kopfbereich ist ' + zahl + ', es sind aber ' + codes.length + ' — node werkzeuge/laender-texte.cjs ausführen');
else ok('Länderzahl im Kopfbereich stimmt (' + zahl + ')');
const faq = (html.match(/<!--auto:faq-laender-->([\s\S]*?)<!--\/auto:faq-laender-->/) || [])[1] || '';
/* Mit Artikel wird das Adjektiv schwach gebeugt: „Vereinigtes Königreich“ → „das Vereinigte Königreich“ */
const schwach = n => n.replace(/^(\S+)es /, '$1e ');
const nichtGenannt = codes.filter(c => ![LAENDER[c].n, LAENDER[c].n.replace(/^(die|das) /, ''), schwach(LAENDER[c].n)].some(n => faq.includes(n)));
if (nichtGenannt.length) fehl('FAQ nennt nicht: ' + nichtGenannt.join(', ') + ' — Generator ausführen');
else ok('FAQ „Für welche Länder" nennt alle Länder');

/* ── 5. Strukturierte Daten auf allen Seiten ──────────────────────── */
console.log('\nStrukturierte Daten');
for (const f of fs.readdirSync(SITE).filter(f => f.endsWith('.html'))) {
  const h = fs.readFileSync(path.join(SITE, f), 'utf8');
  const lds = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  let gut = 0;
  for (const m of lds) {
    try {
      const d = JSON.parse(m[1]); gut++;
      for (const k of (d['@graph'] || [d]))
        if (k['@type'] === 'Organization' && Array.isArray(k.areaServed)) {
          const fehlt = codes.filter(c => !k.areaServed.includes(c));
          if (fehlt.length) fehl(f + ': areaServed ohne ' + fehlt.join(', ') + ' — Generator ausführen');
        }
    } catch (e) { fehl(f + ': ungültiges JSON-LD — ' + e.message); }
  }
  if (lds.length) ok(f + ': ' + gut + '/' + lds.length + ' JSON-LD gültig');
}

/* ── 6. Sitemap ───────────────────────────────────────────────────── */
console.log('\nSitemap');
const sm = fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8');
const locs = [...sm.matchAll(/<loc>https:\/\/autoduell\.com\/([^<]*)<\/loc>/g)].map(m => m[1]);
for (const l of locs) {
  const datei = l === '' ? 'index.html' : (l.endsWith('.html') ? l : l + '.html');
  if (!fs.existsSync(path.join(SITE, datei))) fehl('Sitemap verweist auf fehlende Datei: /' + l);
}
ok(locs.length + ' Adressen, alle mit Datei');

/* ── 7. Netlify-Funktionen ────────────────────────────────────────── */
console.log('\nFunktionen');
const fdir = path.join(WURZEL, 'netlify', 'functions');
for (const f of fs.readdirSync(fdir).filter(f => f.endsWith('.js'))) {
  try { execFileSync(process.execPath, ['--check', path.join(fdir, f)], { stdio: 'pipe' }); ok(f); }
  catch (e) { fehl(f + ': ' + String(e.stderr || e.message).split('\n')[0]); }
}

/* ── 8. Im Browser ────────────────────────────────────────────────── */
async function browserPruefung() {
  console.log('\nIm Browser');
  let pw = null;
  for (const name of ['playwright', 'playwright-core']) {
    try { pw = require(name); break; } catch (e) {}
    try { pw = require(path.join('/tmp/pruefwerkzeug/node_modules', name)); break; } catch (e) {}
  }
  if (!pw) { fehl('Kein Playwright gefunden — npm i --prefix /tmp/pruefwerkzeug playwright-core'); return; }
  const exe = fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
  let browser;
  try { browser = await pw.chromium.launch(exe ? { executablePath: exe } : {}); }
  catch (e) { fehl('Browser startet nicht: ' + e.message.split('\n')[0]); return; }

  const seite = await browser.newPage();
  const seitenfehler = [];
  seite.on('pageerror', e => seitenfehler.push(e.message));
  await seite.goto('file://' + path.join(SITE, 'index.html'), { waitUntil: 'load' });
  await seite.waitForTimeout(1500);

  const ergebnis = await seite.evaluate(() => {
    const MUSTER = [
      { b: 'Muster', m: 'Benziner', mb: 'Benziner', mv: '', p: 32000, f: 'Benzin', kw: 110, ps: 150, co2: 128, vb: 5.6, cc: 1498, kg: 1320, ac: 8.5, bd: 'Kompakt' },
      { b: 'Muster', m: 'Diesel', mb: 'Diesel', mv: '', p: 45000, f: 'Diesel', kw: 140, ps: 190, co2: 145, vb: 5.5, cc: 1968, kg: 1700, ac: 8.5, bd: 'SUV' },
      { b: 'Muster', m: 'Elektro', mb: 'Elektro', mv: '', p: 40000, f: 'Elektro', kw: 150, ps: 204, co2: 0, vb: 15.5, cc: 0, kg: 1850, ac: 7.5, bd: 'Kompakt' },
      { b: 'Muster', m: 'Hybrid', mb: 'Hybrid', mv: '', p: 48000, f: 'Hybrid (Benzin)', kw: 200, ps: 272, co2: 25, vb: 1.1, cc: 1498, kg: 1850, ac: 7.2, bd: 'SUV' },
      { b: 'Muster', m: 'Sport', mb: 'Sport', mv: '', p: 120000, f: 'Benzin', kw: 400, ps: 544, co2: 260, vb: 11.5, cc: 3982, kg: 1800, ac: 3.6, bd: 'Sportwagen' },
    ];
    const probleme = [], zeilen = [];
    for (const c of Object.keys(LAENDER)) {
      try { setCountry(c); } catch (e) { probleme.push(c + ': setCountry — ' + e.message); }
      for (const a of MUSTER) {
        try {
          const t = TAXFN[c](a);
          if (!Array.isArray(t.lines)) probleme.push(c + ' ' + a.m + ': lines fehlt');
          for (const w of ['once', 'yearly'])
            if (!isFinite(t[w]) || t[w] < 0) probleme.push(c + ' ' + a.m + ': ' + w + ' = ' + t[w]);
          if (typeof t.cur !== 'string') probleme.push(c + ' ' + a.m + ': cur fehlt');
          if (a.m === 'Benziner') zeilen.push(c + ': einmalig ' + Math.round(t.once) + ' · jährlich ' + Math.round(t.yearly) + ' ' + t.cur);
        } catch (e) { probleme.push(c + ' ' + a.m + ': ' + e.message); }
      }
      for (const ziel of ['AT', 'DE']) {
        if (ziel === c) continue;
        for (const art of ['spedition', 'selbst']) {
          try {
            const u = ueberfuehrung(c, ziel, art, MUSTER[0]);
            if (!isFinite(u.summe) || u.summe <= 0) probleme.push(c + '→' + ziel + ' ' + art + ': Summe ' + u.summe);
          } catch (e) { probleme.push(c + '→' + ziel + ' ' + art + ': ' + e.message); }
        }
      }
    }
    try { setCountry('AT'); renderAll(); } catch (e) { probleme.push('renderAll: ' + e.message); }
    return { probleme, zeilen };
  });

  if (seitenfehler.length) seitenfehler.forEach(e => fehl('Seitenfehler: ' + e.slice(0, 160)));
  else ok('Seite lädt ohne JavaScript-Fehler');
  if (ergebnis.probleme.length) ergebnis.probleme.forEach(p => fehl(p));
  else ok('Alle Steuerrechner und Überführungen liefern gültige Werte');
  console.log('\n  Musterbenziner (32.000 €, 110 kW, 128 g/km):');
  ergebnis.zeilen.forEach(z => console.log('    ' + z));
  await browser.close();
}

(async () => {
  if (!process.argv.includes('--ohne-browser')) await browserPruefung();
  else hinweis('Browserprüfung übersprungen (--ohne-browser)');
  console.log('\n' + (fehler.length ? '✗ ' + fehler.length + ' Fehler' : '✓ Alles in Ordnung')
    + (hinweise.length ? ' · ' + hinweise.length + ' Hinweise' : ''));
  process.exit(fehler.length ? 1 : 0);
})();
