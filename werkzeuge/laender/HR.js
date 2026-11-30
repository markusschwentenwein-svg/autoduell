/* Kroatien: eine einmalige und zwei jährliche Abgaben, alle in Euro.
   1. Sonderabgabe auf Kraftfahrzeuge PPMV (posebni porez na motorna vozila)
      bei der Erstzulassung — Uredba NN 156/2022, Art. 2 Abs. 3, Tabellen 4–6
      (Erstzulassung ab 1. 1. 2021, WLTP). PPMV = Preisanteil + CO2-Anteil.
      Preisanteil: fester Betrag der Preisgruppe + Prozentsatz auf den Teil
      über der unteren Gruppengrenze; Basis ist der Preis mit PDV, ohne PPMV.
      CO2-Anteil: fester Betrag der Stufe + Betrag je g/km über der unteren
      Stufengrenze; unter 95 g/km 0 €. Diesel nach Tabelle 5, alle anderen
      Kraftstoffe (Benzin, Hybride) nach Tabelle 6. Elektroautos und 0 g/km
      sind nicht steuerpflichtig (Gesetz Art. 5 Abs. 2).
      Plug-in-Hybride bekommen einen Abschlag in Prozent ihrer elektrischen
      Reichweite (Art. 12 Abs. 4) — die Seite kennt die Reichweite nicht,
      daher ohne Abschlag (Obergrenze).
   2. Jahresgebühr für die Straßenbenutzung (godišnja naknada za uporabu
      javnih cesta) — Pravilnik NN 155/2025: GN = 40 € × K, K nach Hubraum;
      Elektroautos K = 0,96. Ab 2027 jährlich an den Verbraucherpreisindex
      angepasst.
   3. Kfz-Steuer (porez na cestovna motorna vozila, Zakon o lokalnim
      porezima) — jährlich nach kW und Alter, für Pkw bis 10 Jahre; hier
      die Spalte „bis 2 Jahre" für einen Neuwagen; keine Befreiung für
      Elektroautos (Art. 12). */
const HR_PREIS = [   // [ab Euro, fester Betrag, Prozentsatz]
  [79633.70, 5640.71, 0.17], [72997.55, 4578.93, 0.16], [66361.41, 3583.51, 0.15],
  [59725.27, 2720.82, 0.13], [53089.13, 1990.84, 0.11], [46452.99, 1393.59, 0.09],
  [39816.85, 929.06, 0.07],  [33180.71, 597.25, 0.05],  [26544.57, 398.17, 0.03],
];
const HR_CO2 = {     // [ab g/km, fester Betrag, Euro je g/km]
  Diesel: [[255, 17590.68, 205.72], [215, 10423.48, 179.18], [190, 6275.98, 165.90],
           [155, 1165.98, 146.00], [125, 429.48, 24.55], [95, 11.28, 13.94]],
  Benzin: [[240, 9794.52, 218.99], [200, 4618.52, 129.40], [175, 2213.02, 96.22],
           [155, 739.82, 73.66], [125, 182.42, 18.58], [95, 3.32, 5.97]],
};
const HR_NAKNADA_ON = 40;
const HR_NAKNADA_K = [[1000, 0.96], [1600, 1.99], [2000, 2.39], [2500, 3.98], [Infinity, 6.37]];
const HR_NAKNADA_K_EV = 0.96;
const HR_KW_STEUER = [[55, 40], [70, 53], [100, 80], [130, 119], [Infinity, 199]];  // bis 2 Jahre

function taxHR(c){
  const naknada = HR_NAKNADA_ON * (c.f === 'Elektro'
    ? HR_NAKNADA_K_EV : HR_NAKNADA_K.find(([bis]) => c.cc <= bis)[1]);
  const kwSteuer = HR_KW_STEUER.find(([bis]) => c.kw <= bis)[1];
  const jahr = naknada + kwSteuer;
  const jaehrlich = [
    {k:'Straßenbenutzungsgebühr (godišnja naknada) pro Jahr', v:fmtE(naknada)},
    {k:'Kfz-Steuer (porez na cestovna motorna vozila) pro Jahr', v:fmtE(kwSteuer)},
  ];
  if(c.f === 'Elektro' || c.co2 <= 0){
    return {
      lines: [{k:'Elektroauto — keine PPMV', v:'0 €', zero:true}, ...jaehrlich],
      once: 0, yearly: jahr, cur: 'EUR'
    };
  }
  const pg = HR_PREIS.find(([ab]) => c.p >= ab);
  const preisteil = pg ? pg[1] + (c.p - pg[0]) * pg[2] : 0;
  const skala = c.f.startsWith('Diesel') ? 'Diesel' : 'Benzin';
  const st = HR_CO2[skala].find(([ab]) => c.co2 > ab);
  const co2teil = st ? st[1] + (c.co2 - st[0]) * st[2] : 0;
  const ppmv = preisteil + co2teil;
  return {
    lines: [{k:'Sonderabgabe auf Kfz (PPMV) bei der Erstzulassung', v:fmtE(ppmv)}, ...jaehrlich],
    once: ppmv, yearly: jahr, cur: 'EUR'
  };
}
