/* Luxemburg: keine Zulassungssteuer, nur die jährliche Kfz-Steuer
   (taxe sur les véhicules automoteurs). Für Pkw mit Erstzulassung ab
   1. 1. 2021 nach dem WLTP-CO2-Wert:
   Steuer = CO2 (g/km) × Kraftstofffaktor × CO2-Faktor
   Kraftstofffaktor: Diesel 0,9, alle anderen 0,6.
   CO2-Faktor: 0,5 bis 90 g/km, je angefangene 10 g/km darüber + 0,1.
   Auf ganze Euro abgerundet, mindestens 30 € (auch Elektro und Wasserstoff).
   Hybride (auch Plug-in) nach ihrem Kraftstoff mit dem amtlichen CO2-Wert. */
const LU_MINDEST = 30;

function taxLU(c){
  const keineZul = {k:'Keine Zulassungssteuer in Luxemburg', v:'0 €', zero:true};
  let steuer = LU_MINDEST;
  if(c.f !== 'Elektro'){
    const co2 = Math.round(c.co2);
    const faktor = co2 <= 90 ? 0.5 : (5 + Math.ceil((co2 - 90) / 10)) / 10;
    const kraftstoff = c.f.startsWith('Diesel') ? 0.9 : 0.6;
    steuer = Math.max(LU_MINDEST, Math.floor(co2 * kraftstoff * faktor + 1e-9));
  }
  return {
    lines: [keineZul, {k:'Kfz-Steuer (taxe sur les véhicules) pro Jahr', v:fmtE(steuer)}],
    once: 0, yearly: steuer, cur: 'EUR'
  };
}
