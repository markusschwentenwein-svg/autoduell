/* Zypern: keine Zulassungssteuer, jährliche Kfz-Steuer nach CO2.
   1. Zulassungssteuer: Die Verbrauchsteuer bei der Zulassung ist für Pkw
      seit 22. 3. 2019 abgeschafft (Gesetz 39(I)/2019). Die Eintragungsgebühr
      von 150 € steckt in „zul“. Der Euro-Norm-Zuschlag im ersten Jahr ist
      für Euro 6 null.
   2. Kfz-Steuer (Gesetz 86/1972, Anhang I Teil I Nr. 8, eingeführt mit
      Gesetz 47(I)/2019): gestaffelt je g CO2/km — bis 120 g 0,50 €,
      bis 150 g 3 €, bis 180 g 5 €, darüber 10 €; höchstens 1.500 €,
      mindestens 10 €, auf ganze Euro abgerundet. WLTP-Werte werden durch
      1,30 geteilt und abgerundet. Hybride nach CO2, Elektroautos 0 €. */
const CY_STUFEN = [[120, 0.5], [150, 3], [180, 5], [Infinity, 10]];

function taxCY(c){
  const keineZul = {k:'Zulassungssteuer — in Zypern abgeschafft', v:'0 €', zero:true};
  if(c.f === 'Elektro'){
    return {
      lines: [keineZul, {k:'Kfz-Steuer — Elektroauto befreit', v:'0 €', zero:true}],
      once: 0, yearly: 0, cur: 'EUR'
    };
  }
  const g = Math.floor(c.co2 / 1.3);
  let jahr = 0, unten = 0;
  for(const [bis, satz] of CY_STUFEN){
    if(g <= unten) break;
    jahr += (Math.min(g, bis) - unten) * satz;
    unten = bis;
  }
  jahr = Math.floor(Math.max(10, Math.min(1500, jahr)));
  return {
    lines: [keineZul, {k:'Kfz-Steuer (nach CO₂) pro Jahr', v:fmtE(jahr)}],
    once: 0, yearly: jahr, cur: 'EUR'
  };
}
