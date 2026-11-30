#!/usr/bin/env node
/* werkzeuge/laender-texte.cjs
 *
 * Erzeugt alle Texte in site/index.html neu, die von der Länderliste
 * abhängen. Einzige Quelle ist das Objekt LAENDER im Skript der Seite —
 * wer ein Land ergänzt, ruft danach dieses Werkzeug auf und muss keine
 * Aufzählung von Hand anfassen.
 *
 * Bereiche zwischen <!--auto:NAME--> und <!--/auto:NAME--> werden
 * überschrieben. Außerdem in den strukturierten Daten: areaServed und
 * die Antwort auf „Für welche Länder gibt es Steuerrechner?".
 *
 * Aufruf:  node werkzeuge/laender-texte.cjs
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DATEI = path.join(__dirname, '..', 'site', 'index.html');
let html = fs.readFileSync(DATEI, 'utf8');

/* ── Länderdaten aus dem Seitenskript lesen ───────────────────────── */
function objekt(name) {
  const start = html.indexOf('const ' + name + ' = {');
  if (start < 0) throw new Error(name + ' nicht gefunden');
  let tiefe = 0, i = html.indexOf('{', start);
  for (; i < html.length; i++) {
    if (html[i] === '{') tiefe++;
    else if (html[i] === '}' && --tiefe === 0) break;
  }
  return new Function('return ' + html.slice(html.indexOf('{', start), i + 1))();
}
const LAENDER = objekt('LAENDER');
const ZENTRUM = objekt('ZENTRUM');
const codes = Object.keys(LAENDER);

/* Ländernamen, die im Satz einen Artikel brauchen */
const ARTIKEL = {
  CH: 'die Schweiz', NL: 'die Niederlande', SK: 'die Slowakei', TR: 'die Türkei',
  UA: 'die Ukraine', MD: 'die Republik Moldau', GB: 'das Vereinigte Königreich',
  VA: 'die Vatikanstadt',
};
/* Zusätze, die beim Land genannt werden sollen */
const ZUSATZ = { CH: 'mit dem Tarif des Kantons Zürich' };

const imSatz = c => (ARTIKEL[c] || LAENDER[c].n) + (ZUSATZ[c] ? ' ' + ZUSATZ[c] : '');
function aufzaehlen(liste) {
  if (liste.length <= 1) return liste.join('');
  return liste.slice(0, -1).join(', ') + ' und ' + liste[liste.length - 1];
}

const voll   = codes.filter(c => LAENDER[c].stufe === 'voll');
const import_ = codes.filter(c => LAENDER[c].stufe !== 'voll');

let faq = 'Vollständig gerechnet werden ' + aufzaehlen(voll.map(imSatz)) + '.';
if (import_.length) {
  faq += ' Für ' + aufzaehlen(import_.map(c => ARTIKEL[c] || LAENDER[c].n))
       + ' sind Import, Umsatzsteuer, Energiekosten und Versicherung hinterlegt;'
       + ' die Fahrzeugsteuern sind dort noch nicht vollständig hinterlegt.';
}
const zentren = codes.map(c => ZENTRUM[c]).join(', ');

/* ── Markierte Bereiche ersetzen ──────────────────────────────────── */
function setze(name, inhalt) {
  const re = new RegExp('(<!--auto:' + name + '-->)[\\s\\S]*?(<!--/auto:' + name + '-->)');
  if (!re.test(html)) throw new Error('Markierung fehlt: ' + name);
  html = html.replace(re, '$1' + inhalt + '$2');
}
setze('faq-laender', faq);
setze('zentren', zentren);
setze('laenderzahl', String(codes.length));

/* ── Strukturierte Daten ──────────────────────────────────────────── */
html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (ganz, json) => {
  let d;
  try { d = JSON.parse(json); } catch (e) { return ganz; }
  let geaendert = false;
  const knoten = d['@graph'] || [d];
  for (const k of knoten) {
    if (k['@type'] === 'Organization' && Array.isArray(k.areaServed)) {
      k.areaServed = codes.slice(); geaendert = true;
    }
    if (k['@type'] === 'FAQPage') {
      for (const q of k.mainEntity || []) {
        if (q.name === 'Für welche Länder gibt es Steuerrechner?') {
          q.acceptedAnswer.text = faq; geaendert = true;
        }
      }
    }
  }
  if (!geaendert) return ganz;
  return '<script type="application/ld+json">\n' + JSON.stringify(d, null, 2) + '\n</script>';
});

fs.writeFileSync(DATEI, html);
console.log('Länder: ' + codes.length + ' (voll ' + voll.length + ', Import ' + import_.length + ')');
console.log('FAQ:    ' + faq);
console.log('Zentren: ' + zentren);
