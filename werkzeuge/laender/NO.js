/* Norwegen: einmalige Abgabe (engangsavgift, Avgiftsgruppe a) bei der
   Erstzulassung plus Verschrottungsabgabe, jährlich nur die
   Verkehrsversicherungsabgabe (trafikkforsikringsavgift). Alles in Kronen.
   Engangsavgift 2026:
   - Gewichtsanteil für alle Pkw, auch Elektro: 12,71 kr je kg Eigengewicht
     über 500 kg (skatteetaten.no).
   - Zusätzlicher Gewichtsanteil nur mit Verbrennungsmotor: 260 kr je kg
     über 1.200 kg (neu 2026).
   - CO2-Anteil (WLTP), stufenweise: 800 kr je g/km bis 100 g, 1.600 kr
     bis 150 g, 3.200 kr bis 225 g, 5.000 kr darüber; kein Abzug mehr für
     niedrige Werte. Elektroautos zahlen keinen CO2-Anteil.
   - NOx-Anteil seit 1. 1. 2026 abgeschafft.
   - Vrakpantavgift 2.400 kr.
   Trafikkforsikringsavgift ab 1. 3. 2026: 9,16 kr je Tag für Elektro,
   6,52 kr für Benzin und Diesel mit Partikelfilter (Euro 6).
   Plug-in- und Mildhybride rechnen wie Verbrenner (Vektfradrag für
   Plug-ins seit 2024 abgeschafft). Die Mehrwertsteuer-Freigrenze für
   Elektroautos (300.000 kr) betrifft den Kaufpreis, nicht diese Abgaben. */
const NO_VEKT = {ab: 500, je: 12.71};
const NO_VEKT_FOSSIL = {ab: 1200, je: 260};
const NO_CO2 = [[100, 800], [150, 1600], [225, 3200], [Infinity, 5000]];
const NO_VRAKPANT = 2400;
const NO_TFA_TAG = {el: 9.16, sonst: 6.52};

function taxNO(c){
  const nok = x => x / WKURS.NOK;
  const el = c.f === 'Elektro';
  const vekt = NO_VEKT.je * Math.max(0, c.kg - NO_VEKT.ab);
  const fossil = el ? 0 : NO_VEKT_FOSSIL.je * Math.max(0, c.kg - NO_VEKT_FOSSIL.ab);
  let co2teil = 0, unten = 0;
  const co2 = el ? 0 : Math.max(0, c.co2);
  for(const [bis, je] of NO_CO2){ co2teil += Math.max(0, Math.min(co2, bis) - unten) * je; unten = bis; }
  const tfa = 365 * (el ? NO_TFA_TAG.el : NO_TFA_TAG.sonst);
  const lines = [{k:'Einmalabgabe (engangsavgift) — Gewichtsanteil', v:fmtE(nok(vekt))}];
  if(el){
    lines.push({k:'Elektroauto — kein CO₂-Anteil und kein Gewichtszuschlag für Verbrenner', v:'0 €', zero:true});
  } else {
    lines.push({k:'Einmalabgabe (engangsavgift) — Gewichtszuschlag für Verbrenner', v:fmtE(nok(fossil)), zero: fossil === 0 || undefined});
    lines.push({k:'Einmalabgabe (engangsavgift) — CO₂-Anteil', v:fmtE(nok(co2teil)), zero: co2teil === 0 || undefined});
  }
  lines.push({k:'Verschrottungsabgabe (vrakpantavgift)', v:fmtE(nok(NO_VRAKPANT))});
  lines.push({k:'Verkehrsversicherungsabgabe (trafikkforsikringsavgift) pro Jahr', v:fmtE(nok(tfa))});
  return { lines, once: nok(vekt + fossil + co2teil + NO_VRAKPANT), yearly: nok(tfa), cur: 'EUR' };
}
