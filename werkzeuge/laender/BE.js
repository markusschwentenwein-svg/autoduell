/* Belgien: Kfz-Steuern sind Sache der Regionen. Gerechnet wird für die
   Flämische Region (Vlaanderen, größte Region), Neuzulassung 2026.
   1. Belasting op inverkeerstelling (BIV), einmalig bei der Zulassung,
      für Typen mit WLTP-Wert (ab 2021):
      BIV = [((CO2 × f × q) / 246)^6 × 4.500 + c] × LC
      f = 1 für Benzin und Diesel, q = 1,245 (2026: 1,07 im Jahr 2021,
      jährlich + 0,035), c (Luftverschmutzung) Euro 6: Benzin 28,54 €,
      Diesel 628,89 €, LC = 100 % für Neuwagen. Mindestens 58,16 €,
      höchstens 14.539,31 € (Werte 1. 7. 2026 – 30. 6. 2027).
      Plug-in-Hybride nach ihrem Kraftstoff mit dem gewichteten CO2-Wert.
      Elektroautos mit Zulassung ab 1. 1. 2026: Pauschale 61,50 €.
   2. Jährliche Verkehrssteuer (jaarlijkse verkeersbelasting): Grundbetrag
      nach Steuer-PS (aus dem Hubraum), korrigiert um CO2 — (CO2 − 149)
      × 0,3 % des Grundbetrags, CO2 zwischen 24 und 500 g/km begrenzt —
      und um die Euronorm (Euro 6: Benzin − 15 %, Diesel + 15 %), dann
      10 % Zuschlag (opdeciem), mindestens 60,94 €. Die Korrekturen werden
      wie in den Beispielen der Quelle additiv angewendet.
      Elektroautos (Zulassung ab 2026): Pauschale 107,16 € pro Jahr. */
const BE_BIV_Q = 1.245;
const BE_BIV_C = {Benzin: 28.54, Diesel: 628.89};
const BE_BIV_MIN = 58.16, BE_BIV_MAX = 14539.31, BE_BIV_ELEKTRO = 61.50;
const BE_JVB = [  // [bis cm³, Grundbetrag ohne Zuschlag]
  [750, 97.44], [950, 121.92], [1150, 176.28], [1350, 230.28], [1550, 284.76],
  [1750, 339.12], [1950, 393.00], [2150, 510.12], [2350, 627.00], [2550, 743.76],
  [2750, 860.88], [3050, 977.76], [3250, 1280.76], [3450, 1584.00], [3650, 1887.12],
  [3950, 2189.52], [4150, 2492.64]];
const BE_JVB_JE_PS_UEBER_20 = 135.84;   // ab 21 Steuer-PS, je weiteres PS
const BE_JVB_MIN = 60.94, BE_JVB_ELEKTRO = 107.16;

function beJvbGrund(cc){
  const stufe = BE_JVB.find(([bis]) => cc <= bis);
  if(stufe) return stufe[1];
  /* über 4.150 cm³: je angefangene 200 cm³ ein Steuer-PS mehr (Annahme) */
  return BE_JVB[BE_JVB.length - 1][1] + Math.ceil((cc - 4150) / 200) * BE_JVB_JE_PS_UEBER_20;
}

function taxBE(c){
  if(c.f === 'Elektro'){
    return {
      lines: [
        {k:'Zulassungssteuer (BIV) in Flandern', v:fmtE(BE_BIV_ELEKTRO)},
        {k:'Jährliche Verkehrssteuer in Flandern', v:fmtE(BE_JVB_ELEKTRO)},
      ],
      once: BE_BIV_ELEKTRO, yearly: BE_JVB_ELEKTRO, cur: 'EUR'
    };
  }
  const diesel = c.f.startsWith('Diesel');
  const biv = Math.min(BE_BIV_MAX, Math.max(BE_BIV_MIN,
    Math.pow(c.co2 * 1 * BE_BIV_Q / 246, 6) * 4500 + (diesel ? BE_BIV_C.Diesel : BE_BIV_C.Benzin)));
  const grund = beJvbGrund(c.cc);
  const co2 = Math.min(500, Math.max(24, c.co2));
  const korrektur = (co2 - 149) * 0.003 + (diesel ? 0.15 : -0.15);
  const jvb = Math.max(BE_JVB_MIN, grund * (1 + korrektur) * 1.10);
  return {
    lines: [
      {k:'Zulassungssteuer (BIV) in Flandern', v:fmtE(biv)},
      {k:'Jährliche Verkehrssteuer in Flandern', v:fmtE(jvb)},
    ],
    once: biv, yearly: jvb, cur: 'EUR'
  };
}
