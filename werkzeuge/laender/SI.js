/* Slowenien: zwei Abgaben, beide in Euro.
   1. Kfz-Steuer DMV (davek na motorna vozila, ZDMV-1, Uradni list RS
      200/2020) bei der Erstzulassung — kein Prozentsatz vom Preis, sondern
      Summe aus CO2-Anteil (Art. 10, WLTP) und Euro-Norm-Anteil (Art. 14),
      je nach Benzin- oder Dieselskala. CO2-Anteil: Mindestbetrag der Klasse
      + Zuschlag je g/km über der unteren Klassengrenze; bis 50 g/km 0 €.
      Hybride rechnen nach der Benzinskala (Art. 10 Abs. 3), Mildhybrid-Diesel
      nach der Dieselskala. Elektroautos: 0 € (Art. 12). Gerechnet mit Euro 6d.
   2. Jährliche Abgabe für die Straßenbenutzung (letna dajatev za uporabo
      vozil v cestnem prometu): Verbrenner und Hybride nach Hubraum,
      Elektroautos seit 1. 1. 2025 nach zulässiger Gesamtmasse (Tagessatz;
      hier mit 365 Tagen). Die Seite kennt nur das Leergewicht — Näherung. */
const SI_CO2 = {   // [ab g/km, Zuschlag je g/km, Mindestbetrag]
  Benzin: [[230, 50, 1498], [190, 30, 298], [140, 5, 48], [100, 0.7, 20], [50, 0.4, 0]],
  Diesel: [[230, 60, 1797], [190, 36, 357], [140, 6, 57], [100, 0.8, 25], [50, 0.5, 0]],
};
const SI_EURO6D = {Benzin: 30, Diesel: 45};
const SI_LETNA = [[1350, 62], [1800, 96], [2500, 153], [3000, 282], [4000, 452], [Infinity, 565]];
const SI_LETNA_EV = {bis1750: 0.118904 * 365, ueber1750: 0.169863 * 365};

function taxSI(c){
  if(c.f === 'Elektro'){
    const jahr = c.kg > 1750 ? SI_LETNA_EV.ueber1750 : SI_LETNA_EV.bis1750;
    return {
      lines: [
        {k:'Elektroauto — keine DMV', v:'0 €', zero:true},
        {k:'Jahresabgabe für die Straßenbenutzung (letna dajatev)', v:fmtE(jahr)},
      ],
      once: 0, yearly: jahr, cur: 'EUR'
    };
  }
  const skala = c.f.startsWith('Diesel') ? 'Diesel' : 'Benzin';
  const stufe = SI_CO2[skala].find(([ab]) => c.co2 > ab);
  const co2teil = stufe ? stufe[2] + stufe[1] * (c.co2 - stufe[0]) : 0;
  const dmv = co2teil + SI_EURO6D[skala];
  const jahr = SI_LETNA.find(([bis]) => c.cc <= bis)[1];
  return {
    lines: [
      {k:'Kfz-Steuer DMV bei der Erstzulassung', v:fmtE(dmv)},
      {k:'Jahresabgabe für die Straßenbenutzung (letna dajatev)', v:fmtE(jahr)},
    ],
    once: dmv, yearly: jahr, cur: 'EUR'
  };
}
