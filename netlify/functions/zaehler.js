// netlify/functions/zaehler.js
// Zählt, wie oft ein Fahrzeug ausgewählt wird und wie viele Anfragen eingehen.
//
// Es werden ausschließlich Summen gespeichert: keine IP-Adresse, keine Kennung,
// kein Cookie. Aus den gespeicherten Daten lässt sich kein Besucher ableiten.
//
// Ablage: Netlify Blobs, ein Datensatz je Kalendermonat.
// Benötigt keine Umgebungsvariablen — auf Netlify ist der Speicher
// automatisch mit der Site verbunden.

const ARTEN = new Set(['ansicht', 'report', 'anfrage']);

const KOPF = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

/* YYYY-MM in Wiener Zeit — der Monatsbericht soll zum österreichischen
   Monatswechsel passen, nicht zum UTC-Monatswechsel. */
function monat(d = new Date()){
  const wien = new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Vienna' }));
  return wien.getFullYear() + '-' + String(wien.getMonth() + 1).padStart(2, '0');
}

async function speicher(){
  const { getStore } = await import('@netlify/blobs');
  return getStore('zaehler');
}

/* Fahrzeugbezeichnungen kommen aus einem Formularfeld — hier wird gekappt
   und bereinigt, damit kein Unsinn im Speicher landet. */
function saubere(text){
  return String(text || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, 80);
}

exports.handler = async (event) => {
  if(event.httpMethod !== 'POST'){
    return { statusCode: 405, headers: KOPF, body: JSON.stringify({ error: 'Nur POST' }) };
  }

  let art, bezeichnung;
  try {
    const eingang = JSON.parse(event.body || '{}');
    art = String(eingang.art || '');
    bezeichnung = saubere(eingang.fahrzeug) || '(ohne Angabe)';
  } catch(e){
    return { statusCode: 400, headers: KOPF, body: JSON.stringify({ error: 'Ungültige Daten' }) };
  }

  if(!ARTEN.has(art)){
    return { statusCode: 400, headers: KOPF, body: JSON.stringify({ error: 'Unbekannte Art' }) };
  }

  try {
    const laden = await speicher();
    const schluessel = monat();
    const stand = (await laden.get(schluessel, { type: 'json' })) || {};

    const eintrag = stand[bezeichnung] || { ansicht: 0, report: 0, anfrage: 0 };
    eintrag[art] = (eintrag[art] || 0) + 1;
    stand[bezeichnung] = eintrag;

    /* Lesen und Schreiben ist nicht atomar. Bei den hier zu erwartenden
       Zugriffszahlen fällt das nicht ins Gewicht; sollten die Zahlen
       einmal vierstellig werden, gehört hier eine echte Zählspalte hin. */
    await laden.setJSON(schluessel, stand);

    return { statusCode: 204, headers: KOPF, body: '' };
  } catch(err){
    /* Eine fehlgeschlagene Zählung darf die Website nie stören. */
    console.error('Zähler:', err.message);
    return { statusCode: 204, headers: KOPF, body: '' };
  }
};
