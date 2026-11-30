/* Dänemark: Zulassungsabgabe (registreringsafgift) und laufende
   Eigentümersteuer (CO2-ejerafgift) belegt — stufe „voll“.
   Registreringsafgift 2026 (Den Juridiske Vejledning 2026-2, I.A.1.4.2):
   auf den steuerpflichtigen Wert (übliche Verkaufspreis inkl. Moms, ohne
   Registreringsafgift; I.A.1.5.1) 25 % bis 76.400 kr, 85 % bis 237.400 kr,
   150 % darüber; dazu CO2-Zuschlag 294 kr je g/km bis 107 g, 587 kr je
   g/km von 107 bis 137 g, 1.115 kr je g/km darüber; abzüglich
   Grundfreibetrag 25.500 kr, nie unter 0.
   Elektroautos (0 g/km, I.A.1.4.5): 40 % der so berechneten Abgabe,
   abzüglich Sonderfreibetrag 161.300 kr (2026). Plug-in-Hybride unter
   50 g/km: 68 %, abzüglich 43.000 kr. Reihenfolge so gewählt, dass die
   Grenze, bis zu der ein Elektroauto nichts zahlt, bei rund 419.000 kr
   liegt (FDM). Der Preis c.p wird als Preis ohne Registreringsafgift
   genommen.
   CO2-ejerafgift (brændstofforbrugsafgiftsloven § 3 c Stk. 1 A; Den
   Juridiske Vejledning 2026-2, I.A.3.3.1): Betrag je Halbjahr nach
   WLTP-CO2 („over X men ikke over Y“ g/km), Satz 2026 = Grundbetrag
   × 1,172, aufgerundet auf volle 10 kr; Elektro fällt in die unterste
   Stufe (460 kr). Diesel zusätzlich Ausgleichsabgabe (udligningsafgift),
   2026 Grundbetrag − 30 %, aufgerundet auf 10 kr. Partikelzuschlag
   (§ 3 b, über 5 mg/km) bei Euro 6 nicht angesetzt. Jährlich = 2 Halbjahre. */
const DK_SKALA = [[76400, 0.25], [237400, 0.85], [Infinity, 1.50]];
const DK_CO2 = [[107, 294], [137, 587], [Infinity, 1115]];
const DK_GRUNDFREI = 25500;
const DK_EL = {anteil: 0.40, frei: 161300};
const DK_PHEV = {anteil: 0.68, frei: 43000, unter: 50};
/* [bis g/km einschließlich, kr je Halbjahr 2026] */
const DK_EJER = [[58,460],[65,520],[73,540],[80,570],[87,600],[102,640],[116,700],[131,760],
  [145,800],[160,1220],[174,1630],[189,2080],[203,2500],[218,2910],[232,3330],[246,3740],
  [262,4180],[277,4600],[290,5020],[319,5840],[350,6720],[377,7550],[409,8380],[433,9230],
  [461,10080],[492,10920],[519,11760],[548,12630],[581,13470],[605,14300],[645,15140],[Infinity,16000]];
const DK_UDLIGNING = [[102,120],[116,520],[131,930],[145,1000],[160,1100],[174,1190],[189,1280],
  [203,1380],[218,1470],[232,1590],[246,1680],[262,1800],[277,1880],[290,1970],[319,2180],
  [350,2360],[377,2550],[409,2770],[433,2930],[461,3110],[492,3340],[519,3520],[548,3710],
  [581,3920],[605,4120],[645,4370],[Infinity,4580]];
const dkStufe = (tab, g) => tab.find(([bis]) => g <= bis)[1];

function taxDK(c){
  const dkk = x => x / WKURS.DKK;
  const wert = c.p * WKURS.DKK;
  let skala = 0, unten = 0;
  for(const [bis, satz] of DK_SKALA){ skala += Math.max(0, Math.min(wert, bis) - unten) * satz; unten = bis; }
  const co2 = c.f === 'Elektro' ? 0 : Math.max(0, c.co2);
  let co2teil = 0; unten = 0;
  for(const [bis, je] of DK_CO2){ co2teil += Math.max(0, Math.min(co2, bis) - unten) * je; unten = bis; }
  let afgift = Math.max(0, skala + co2teil - DK_GRUNDFREI);
  let k = 'Zulassungsabgabe (registreringsafgift)';
  if(c.f === 'Elektro'){
    afgift = Math.max(0, afgift * DK_EL.anteil - DK_EL.frei);
    k = 'Zulassungsabgabe (registreringsafgift), Elektroauto ermäßigt';
  } else if(c.f === 'Hybrid (Benzin)' && co2 < DK_PHEV.unter){
    afgift = Math.max(0, afgift * DK_PHEV.anteil - DK_PHEV.frei);
    k = 'Zulassungsabgabe (registreringsafgift), Plug-in-Hybrid ermäßigt';
  }
  const ejer = 2 * dkStufe(DK_EJER, co2);
  const lines = [
    {k, v:fmtE(dkk(afgift)), zero: afgift === 0 || undefined},
    {k:'Eigentümersteuer (grøn ejerafgift) pro Jahr', v:fmtE(dkk(ejer))},
  ];
  let jahr = ejer;
  if(c.f === 'Diesel' || c.f === 'Diesel (Mildhybrid)'){
    const udl = 2 * dkStufe(DK_UDLIGNING, co2);
    jahr += udl;
    lines.push({k:'Ausgleichsabgabe Diesel (udligningsafgift) pro Jahr', v:fmtE(dkk(udl))});
  }
  return { lines, once: dkk(afgift), yearly: dkk(jahr), cur: 'EUR' };
}
