/* Schweden: keine Zulassungssteuer, nur die jährliche Fahrzeugsteuer
   (fordonsskatt, Vägtrafikskattelag 2006:227, 2 kap.), in Kronen.
   Für Pkw ab Fordonsår 2018 mit erster Steuerpflicht ab 1. 6. 2022:
   Grundbetrag 360 kr (2 kap. 8 §) + CO2-Betrag (WLTP, gemischter Betrieb).
   In den ersten drei Jahren gilt der Malus (2 kap. 9 a §): 107 kr je Gramm
   über 75 bis einschließlich 125 g/km, 132 kr je Gramm darüber. Danach
   22 kr je Gramm über 111 g/km (2 kap. 9 §).
   Diesel (2 kap. 7 § Abs. 3, 10 §): zusätzlich Kraftstoffzuschlag
   13,52 kr × CO2 g/km (auf den gesamten Wert) und Umweltzuschlag 250 kr —
   auch während der Malus-Jahre. Der alte Faktor 2,37 gilt nur vor 7/2018.
   Hybride rechnen nach ihrem Kraftstoff mit dem gewichteten CO2-Wert
   (1 kap. 6 b §), Elektroautos zahlen nur den Grundbetrag.
   Gerechnet wird das Malus-Jahr (Neuwagen); ab Jahr 4 als Hinweiszeile. */
const SE_GRUND = 360;
const SE_MALUS = [[75, 107], [125, 132]];   // [über g/km, kr je Gramm]
const SE_NACH_MALUS = {ab: 111, je: 22};
const SE_DIESEL_JE_G = 13.52;
const SE_DIESEL_UMWELT = 250;

function taxSE(c){
  const sek = x => x / WKURS.SEK;
  const co2 = c.f === 'Elektro' ? 0 : Math.max(0, c.co2);
  const malus = SE_MALUS[0][1] * Math.max(0, Math.min(co2, SE_MALUS[1][0]) - SE_MALUS[0][0])
              + SE_MALUS[1][1] * Math.max(0, co2 - SE_MALUS[1][0]);
  const spaeter = SE_NACH_MALUS.je * Math.max(0, co2 - SE_NACH_MALUS.ab);
  const diesel = c.f.startsWith('Diesel') ? SE_DIESEL_JE_G * co2 + SE_DIESEL_UMWELT : 0;
  const jahr = sek(SE_GRUND + malus + diesel);
  const abJahr4 = sek(SE_GRUND + spaeter + diesel);
  const lines = [{k:'Keine Zulassungssteuer in Schweden', v:'0 €', zero:true}];
  if(c.f === 'Elektro'){
    lines.push({k:'Fahrzeugsteuer (fordonsskatt) pro Jahr, nur Grundbetrag', v:fmtE(jahr)});
  } else {
    lines.push({k:'Fahrzeugsteuer (fordonsskatt) mit Malus pro Jahr, erste drei Jahre', v:fmtE(jahr)});
    if(Math.abs(abJahr4 - jahr) > 0.5)
      lines.push({k:'Fahrzeugsteuer ab dem vierten Jahr pro Jahr', v:fmtE(abJahr4), muted:true});
  }
  return { lines, once: 0, yearly: jahr, cur: 'EUR' };
}
