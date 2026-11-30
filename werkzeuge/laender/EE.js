/* Estland: Registrierungsgebühr bei der Erstzulassung und jährliche
   Kfz-Steuer (Automaks seit 2025), Sätze 2026.
   1. Registrierungsgebühr (registreerimistasu, Liiklusseadus § 190²²):
      150 € Grundbetrag + CO2-Anteil gestaffelt ab dem 1. Gramm WLTP:
      bis 117 g 5 €/g, 118–150 g 10 €/g, 151–200 g 30 €/g, ab 201 g 50 €/g
      + 2 € je kg Gesamtmasse über 2.000 kg (Plug-in 2.200 kg), höchstens
      2.000 €. Elektro: 150 € + 2 €/kg über 2.400 kg, höchstens 2.200 €.
      Neuwagen ohne Altersabschlag.
   2. Kfz-Steuer (mootorsõidukimaks, MSMS § 12): 50 € Grundbetrag
      + 3 €/g für 118–150 g, 3,5 €/g für 151–200 g, 4 €/g ab 201 g
      + 0,40 € je kg Gesamtmasse über 2.000 kg (Plug-in 2.200 kg),
      höchstens 400 €. Elektro: 50 € + 0,40 €/kg über 2.400 kg, höchstens 440 €.
   Gesetz und Rechner nehmen die zulässige Gesamtmasse (täismass); die
   Seite kennt nur das Eigengewicht — genähert als Eigengewicht + 450 kg
   (wie Finnland). Mild- und Vollhybride rechnen wie Verbrenner,
   „Hybrid (Benzin)“ bis 50 g/km gilt als Plug-in. Die anteilige Steuer im
   Zulassungsjahr ist nicht modelliert (volles Jahr). */
const EE_ZUSCHLAG_GESAMTMASSE = 450;
const EE_REG_STUFEN = [[117, 5], [150, 10], [200, 30], [Infinity, 50]];
const EE_JAHR_STUFEN = [[117, 0], [150, 3], [200, 3.5], [Infinity, 4]];

function eeStaffel(g, stufen){
  let summe = 0, unten = 0;
  for(const [bis, satz] of stufen){
    if(g <= unten) break;
    summe += (Math.min(g, bis) - unten) * satz;
    unten = bis;
  }
  return summe;
}

function taxEE(c){
  const masse = c.kg + EE_ZUSCHLAG_GESAMTMASSE;
  const elektro = c.f === 'Elektro';
  const plugin = c.f === 'Hybrid (Benzin)' && c.co2 <= 50;
  const schwelle = elektro ? 2400 : plugin ? 2200 : 2000;
  const ueber = Math.max(0, masse - schwelle);
  const g = elektro ? 0 : Math.floor(c.co2);

  const reg = Math.round((150 + eeStaffel(g, EE_REG_STUFEN)
                          + Math.min(elektro ? 2200 : 2000, ueber * 2)) * 100) / 100;
  const jahr = Math.round((50 + eeStaffel(g, EE_JAHR_STUFEN)
                           + Math.min(elektro ? 440 : 400, ueber * 0.40)) * 100) / 100;
  return {
    lines: [
      {k: elektro ? 'Registrierungsgebühr (registreerimistasu), Elektroauto nach Masse'
                  : 'Registrierungsgebühr (registreerimistasu) nach CO₂ und Masse', v:fmtE(reg)},
      {k: elektro ? 'Kfz-Steuer (mootorsõidukimaks), Elektroauto nach Masse, pro Jahr'
                  : 'Kfz-Steuer (mootorsõidukimaks) nach CO₂ und Masse, pro Jahr', v:fmtE(jahr)},
    ],
    once: reg, yearly: jahr, cur: 'EUR'
  };
}
