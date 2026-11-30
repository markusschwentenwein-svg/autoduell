/* Frankreich: nur Abgaben bei der Erstzulassung, keine jährliche Kfz-Steuer
   für Privat-Pkw. Alle Beträge in Euro, Barème 2026 (gültig seit 1. 1. 2026).
   1. Malus CO2 (taxe sur les émissions de CO2, CIBS L421-62): fester Betrag
      je g/km WLTP ab 108 g/km, Deckel 80.000 € ab 192 g/km.
   2. Malus au poids (taxe sur la masse en ordre de marche): ab 1.500 kg,
      gestaffelt wie eine Einkommensteuer — 10 €/kg bis 1.699 kg, 15 €/kg bis
      1.799, 20 €/kg bis 1.899, 25 €/kg bis 1.999, darüber 30 €/kg.
      Plug-in-Hybride (hier „Hybrid (Benzin)", Reichweite > 50 km angenommen)
      200 kg Abschlag, höchstens 15 % der Masse. Elektroautos befreit.
      CO2-Malus und Gewichtsmalus zusammen höchstens 80.000 €.
   3. Zulassungsbescheinigung (carte grise), hier Region Île-de-France:
      Regionalsteuer 68,95 € je Steuer-PS (54,95 € + 14 € Zuschlag seit
      1. 3. 2026) + Verwaltungsgebühr 11 € + Versand 2,76 €. Steuer-PS:
      PA = 1,80 × (kW/100)² + 3,87 × (kW/100) + 1,34, auf ganze PS
      gerundet, 0,5 aufwärts (CIBS L421-16, für Typen ab 1. 11. 2019).
      Elektroautos zahlen keine Regionalsteuer und keine Verwaltungsgebühr. */
const FR_MALUS_CO2 = [   // Euro für 108, 109, … 191 g/km
  50, 75, 100, 125, 150, 170, 190, 210, 230, 240, 260, 280, 310, 330, 360, 400,
  450, 540, 650, 740, 818, 898, 983, 1074, 1172, 1276, 1386, 1504, 1629, 1761,
  1901, 2049, 2205, 2370, 2544, 2726, 2918, 3119, 3331, 3552, 3784, 4026, 4279,
  4543, 4818, 5105, 5404, 5715, 6126, 6637, 7248, 7959, 8770, 9681, 10692, 11803,
  13014, 14325, 15736, 17247, 18858, 20569, 22380, 24291, 26302, 28413, 30624,
  32935, 35346, 37857, 40468, 43179, 45990, 48901, 51912, 55023, 58134, 61245,
  64356, 67467, 70578, 73689, 76800, 79911];
const FR_MALUS_DECKEL = 80000;
const FR_GEWICHT = [[1500, 10], [1700, 15], [1800, 20], [1900, 25], [2000, 30]];  // [ab kg, €/kg]
const FR_CV_EURO = 68.95;      // Île-de-France 2026
const FR_TAXE_FIXE = 11;
const FR_ACHEMINEMENT = 2.76;

function frGewichtsmalus(kg){
  let summe = 0;
  FR_GEWICHT.forEach(([ab, satz], i) => {
    const bis = i + 1 < FR_GEWICHT.length ? FR_GEWICHT[i + 1][0] : Infinity;
    if(kg > ab) summe += (Math.min(kg, bis) - ab) * satz;
  });
  return summe;
}

function taxFR(c){
  const keineJahressteuer = {k:'Keine jährliche Kfz-Steuer für Privat-Pkw', v:'0 €', zero:true};
  if(c.f === 'Elektro'){
    return {
      lines: [
        {k:'Elektroauto — kein Malus, keine Regionalsteuer', v:'0 €', zero:true},
        {k:'Zulassungsbescheinigung (carte grise), Île-de-France', v:fmtE(FR_ACHEMINEMENT)},
        keineJahressteuer,
      ],
      once: FR_ACHEMINEMENT, yearly: 0, cur: 'EUR'
    };
  }
  const co2 = Math.round(c.co2);
  const malusCO2 = co2 < 108 ? 0 : co2 > 191 ? FR_MALUS_DECKEL : FR_MALUS_CO2[co2 - 108];
  let masse = c.kg;
  if(c.f === 'Hybrid (Benzin)') masse -= Math.min(200, 0.15 * c.kg);
  const malusGewicht = Math.min(frGewichtsmalus(masse), FR_MALUS_DECKEL - malusCO2);
  const pm = c.kw / 100;
  const cv = Math.round(1.80 * pm * pm + 3.87 * pm + 1.34);
  const carteGrise = cv * FR_CV_EURO + FR_TAXE_FIXE + FR_ACHEMINEMENT;
  const lines = [{k:'Malus CO₂ (malus écologique)', v:fmtE(malusCO2), zero: malusCO2 === 0}];
  if(malusGewicht > 0) lines.push({k:'Malus au poids (Gewichtsmalus)', v:fmtE(malusGewicht)});
  lines.push({k:'Zulassungsbescheinigung (carte grise), Île-de-France', v:fmtE(carteGrise)}, keineJahressteuer);
  return { lines, once: malusCO2 + malusGewicht + carteGrise, yearly: 0, cur: 'EUR' };
}
