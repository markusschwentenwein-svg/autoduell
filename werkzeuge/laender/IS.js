/* Island: Verbrauchsabgabe bei der Einfuhr, Fahrzeugsteuer je Halbjahr,
   Kilometergebühr — Beträge in Kronen.
   1. Vörugjald (Lög 29/1993 Art. 3 in der Fassung von Lög 99/2025, ab
      1. 1. 2026): Satz = 10 % + 0,34 % je g CO₂ (WLTP) über 30 g/km,
      höchstens 70 %. Fahrzeuge nur mit Strom, Methan oder Wasserstoff sind
      befreit. Plug-in und Hybride nach CO₂ wie Verbrenner.
      Bemessung auf dem Zollwert — hier Bruttopreis ÷ 1,24 angenommen. Die
      Mehrwertsteuer (24 %) wird auf Zollwert + Vörugjald erhoben; der
      Anteil auf das Vörugjald ist als eigene Zeile ausgewiesen.
   2. Bifreiðagjald (Lög 39/1988 Art. 2, Fassung 2026): je Halbjahr
      21.260 kr + 154 kr je g CO₂ (WLTP) über 204 g/km; Elektro zahlt das
      Mindestgebühr (= Grundbetrag angenommen). Zwei Perioden je Jahr.
   3. Kílómetragjald 6,95 kr je km für alle Pkw seit 1. 1. 2026 — hängt von
      der Fahrleistung ab und steht deshalb nur als Hinweiszeile da.
      Gleichzeitig entfielen die Mengensteuern auf Benzin und Diesel. */
const IS_GRUND = 0.10, IS_JE_G = 0.0034, IS_AB_G = 30, IS_MAX = 0.70;
const IS_BIFR_GRUND = 21260, IS_BIFR_JE_G = 154, IS_BIFR_AB_G = 204;
const IS_KM_GEBUEHR = 6.95;

function taxIS(c){
  const isk = x => x / WKURS.ISK;
  const lines = [];
  let einmal = 0;
  if(c.f === 'Elektro'){
    lines.push({k:'Elektroauto — Verbrauchsabgabe (vörugjald) entfällt', v:'0 €', zero:true});
  } else {
    const satz = Math.min(IS_MAX, IS_GRUND + IS_JE_G * Math.max(0, (c.co2 || 0) - IS_AB_G));
    const zollwert = c.p / 1.24;
    const vg = zollwert * satz;
    const mwst = vg * 0.24;
    lines.push({k:'Verbrauchsabgabe (vörugjald) nach CO₂', v:fmtE(vg)});
    lines.push({k:'Mehrwertsteuer auf die Verbrauchsabgabe', v:fmtE(mwst)});
    einmal = vg + mwst;
  }
  const halbjahr = IS_BIFR_GRUND + IS_BIFR_JE_G * Math.max(0, (c.co2 || 0) - IS_BIFR_AB_G);
  const jahr = isk(2 * halbjahr);
  lines.push({k:'Fahrzeugsteuer (bifreiðagjald) pro Jahr', v:fmtE(jahr)});
  lines.push({k:'Kilometergebühr (kílómetragjald) je tausend Kilometer — nicht in der Jahressumme', v:fmtE(isk(IS_KM_GEBUEHR * 1000)), zero:true});
  return {lines, once: einmal, yearly: jahr, cur:'EUR'};
}
