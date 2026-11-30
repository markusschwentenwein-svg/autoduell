/* Portugal (Festland): eine einmalige und eine jährliche Abgabe, in Euro.
   Tabellen der Lei 82/2023, durch den Haushalt 2026 (Lei 73-A/2025) nicht
   geändert.
   1. Fahrzeugsteuer ISV (imposto sobre veículos, Código do ISV art. 7,
      Tabela A) bei der Erstzulassung = Hubraum-Anteil + Umwelt-Anteil (WLTP),
      je „Betrag × Satz − Abzugsbetrag“; mindestens 100 €. Diesel nach eigener
      CO2-Tabelle und +500 € (art. 7 n.º 3; entfällt, wenn die COC eine
      Partikelemission unter 0,001 g/km ausweist — hier als Obergrenze
      gerechnet). Plug-in-Hybride (Reichweite ≥ 50 km angenommen) mit
      unter 50 g/km zahlen 25 % (art. 8 n.º 1 d). Vollhybride ohne Stecker
      und Mildhybride zahlen voll. Elektroautos fallen nicht unter die ISV.
      Die ISV gehört zur Bemessungsgrundlage der IVA (CIVA art. 16 n.º 5 a),
      daher kommen 23 % IVA auf die ISV hinzu.
   2. Verkehrssteuer IUC Kategorie B (Código do IUC art. 10) jährlich =
      (Hubraum-Betrag + CO2-Betrag WLTP + Zusatzbetrag über 205 g/km)
      × 1,15 (Erstzulassung ab 2010), bei Diesel zuzüglich Dieselzuschlag
      nach Hubraum (ohne Koeffizient). Elektroautos befreit (art. 5). */
const PT_ISV_HUBRAUM = [[1000, 1.09, 849.03], [1250, 1.18, 850.69], [Infinity, 5.61, 6194.88]];
const PT_ISV_CO2 = {   // [bis g/km, Satz, Abzugsbetrag]
  Benzin: [[110, 0.44, 43.02], [115, 1.10, 115.80], [120, 1.38, 147.79], [130, 5.27, 619.17],
           [145, 6.38, 762.73], [175, 41.54, 5819.56], [195, 51.38, 7247.39],
           [235, 193.01, 34190.52], [Infinity, 233.81, 41910.96]],
  Diesel: [[110, 1.72, 11.50], [120, 18.96, 1906.19], [140, 65.04, 7360.85], [150, 127.40, 16080.57],
           [160, 160.81, 21176.06], [170, 221.69, 29227.38], [190, 274.08, 36987.98],
           [Infinity, 282.35, 38271.32]],
};
const PT_ISV_MIN = 100;
const PT_ISV_DIESEL = 500;
const PT_ISV_PHEV = 0.25;
const PT_IVA = 0.23;
const PT_IUC_HUBRAUM = [[1250, 31.77], [1750, 63.74], [2500, 127.35], [Infinity, 435.84]];
const PT_IUC_CO2 = [[140, 65.15], [205, 97.63], [260, 212.04], [Infinity, 363.25]];
const PT_IUC_CO2_ZUSATZ = [[205, 0], [260, 31.77], [Infinity, 63.74]];
const PT_IUC_KOEFF = 1.15;
const PT_IUC_DIESEL = [[1250, 5.02], [1750, 10.07], [2500, 20.12], [Infinity, 68.85]];

function taxPT(c){
  if(c.f === 'Elektro'){
    return {
      lines: [{k:'Elektroauto — keine ISV und keine IUC', v:'0 €', zero:true}],
      once: 0, yearly: 0, cur: 'EUR'
    };
  }
  const diesel = c.f.startsWith('Diesel');
  const co2 = Math.round(c.co2);
  const hs = PT_ISV_HUBRAUM.find(([bis]) => c.cc <= bis);
  const us = PT_ISV_CO2[diesel ? 'Diesel' : 'Benzin'].find(([bis]) => co2 <= bis);
  let isv = Math.max(PT_ISV_MIN, (c.cc * hs[1] - hs[2]) + (co2 * us[1] - us[2]));
  const phev = c.f === 'Hybrid (Benzin)' && co2 < 50;
  if(phev) isv *= PT_ISV_PHEV;
  const lines = [{k: phev ? 'Fahrzeugsteuer ISV, Plug-in-Hybrid ermäßigt' : 'Fahrzeugsteuer bei der Zulassung (ISV)', v:fmtE(isv)}];
  if(diesel){
    isv += PT_ISV_DIESEL;
    lines.push({k:'Dieselzuschlag zur ISV (entfällt bei sehr geringer Partikelemission laut COC)', v:fmtE(PT_ISV_DIESEL)});
  }
  const iva = isv * PT_IVA;
  lines.push({k:'Umsatzsteuer auf die ISV', v:fmtE(iva)});
  let iuc = (PT_IUC_HUBRAUM.find(([bis]) => c.cc <= bis)[1]
           + PT_IUC_CO2.find(([bis]) => co2 <= bis)[1]
           + PT_IUC_CO2_ZUSATZ.find(([bis]) => co2 <= bis)[1]) * PT_IUC_KOEFF;
  if(diesel) iuc += PT_IUC_DIESEL.find(([bis]) => c.cc <= bis)[1];
  lines.push({k:'Verkehrssteuer (IUC) pro Jahr', v:fmtE(iuc)});
  return { lines, once: isv + iva, yearly: iuc, cur: 'EUR' };
}
