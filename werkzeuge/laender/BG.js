/* Bulgarien (Euro seit 1. 1. 2026): keine Zulassungssteuer, eine jährliche
   Kfz-Steuer der Gemeinde, hier der Tarif der Hauptstadt Sofia.
   1. Erwerbsteuer (данък при придобиване, ЗМДТ Art. 44): fällt nach Art. 44
      Abs. 4 nicht an, wenn das Fahrzeug beim Erwerb noch nicht in Bulgarien
      zugelassen war — beim Neuwagen also nicht (Stellungnahmen der NAP).
   2. Kfz-Steuer (данък върху превозните средства, ЗМДТ Art. 55):
      Leistung in kW × Satz je kW der Leistungsstufe (gilt für die ganze
      Leistung, nicht gestaffelt) × Alterskoeffizient × Umweltkoeffizient.
      Sofia 2026: 0,17 / 0,28 / 0,62 / 0,73 / 0,94 / 1,24 € je kW für bis 55 /
      74 / 110 / 150 / 245 / darüber. Alter bis 5 Jahre: 2,3. Euro 6: 0,40.
      Elektroautos sind befreit (Art. 58), Hybride nicht — für sie zählt
      laut Quellen nur die kW des Verbrennungsmotors; die Seite kennt nur
      die Systemleistung, daher eher zu hoch. */
const BG_SOFIA_JE_KW = [[55, 0.17], [74, 0.28], [110, 0.62], [150, 0.73], [245, 0.94], [Infinity, 1.24]];
const BG_ALTER_BIS_5 = 2.3;
const BG_EURO6 = 0.40;

function taxBG(c){
  const keineErwerb = {k:'Erwerbsteuer — entfällt beim Neuwagen ohne Vorzulassung', v:'0 €', zero:true};
  if(c.f === 'Elektro'){
    return {
      lines: [keineErwerb, {k:'Elektroauto — Kfz-Steuer entfällt', v:'0 €', zero:true}],
      once: 0, yearly: 0, cur: 'EUR'
    };
  }
  const satz = BG_SOFIA_JE_KW.find(([bis]) => c.kw <= bis)[1];
  const jahr = c.kw * satz * BG_ALTER_BIS_5 * BG_EURO6;
  return {
    lines: [keineErwerb, {k:'Kfz-Steuer (данък МПС) pro Jahr, Tarif Sofia', v:fmtE(jahr)}],
    once: 0, yearly: jahr, cur: 'EUR'
  };
}
