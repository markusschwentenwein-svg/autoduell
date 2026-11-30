/* Litauen: einmalige Registrierungssteuer nach CO2, keine jährliche Kfz-Steuer.
   1. Registrierungssteuer (motorinių transporto priemonių registracijos
      mokestis, seit 1. 7. 2020, M1): fällig bei der Erstzulassung erst über
      130 g/km. Fester Betrag je 10-g-Stufe, getrennt nach Kraftstoff —
      Spalte Diesel (auch Diesel/Elektro), Spalte Benzin (auch Benzin/Elektro).
      Beträge 2026 nach Indexierung (Faktor 1,442) laut Regitra-Tabelle vom
      9. 1. 2026. Euro-Norm ohne Einfluss. Plug-in nach gewichtetem WLTP-Wert,
      Elektro 0 €.
   2. Eine jährliche Kfz-Steuer für private Pkw gibt es 2026 nicht (Entwürfe
      einer jährlichen Umweltsteuer und einer Luxussteuer abgelehnt). */
const LT_STUFEN = [ // [bis g/km, Benzin €, Diesel €]
  [130, 0, 0], [140, 21.63, 43.26], [150, 43.26, 86.52], [160, 64.89, 129.78],
  [170, 86.52, 173.04], [180, 108.15, 216.30], [190, 129.78, 259.56],
  [200, 151.41, 302.82], [210, 173.04, 346.08], [220, 194.67, 389.34],
  [230, 216.30, 432.60], [240, 237.93, 475.86], [250, 259.56, 519.12],
  [260, 281.19, 562.38], [270, 302.82, 605.64], [280, 324.45, 648.90],
  [290, 346.08, 692.16], [300, 367.71, 735.42], [Infinity, 389.34, 778.68]];

function taxLT(c){
  const keineJahr = {k:'Jährliche Kfz-Steuer — für private Pkw in Litauen nicht erhoben', v:'0 €', zero:true};
  if(c.f === 'Elektro'){
    return {
      lines: [{k:'Registrierungssteuer — Elektroauto befreit', v:'0 €', zero:true}, keineJahr],
      once: 0, yearly: 0, cur: 'EUR'
    };
  }
  const diesel = c.f === 'Diesel' || c.f === 'Diesel (Mildhybrid)';
  const g = Math.ceil(c.co2);
  const stufe = LT_STUFEN.find(([bis]) => g <= bis);
  const reg = diesel ? stufe[2] : stufe[1];
  return {
    lines: [
      {k:'Registrierungssteuer (registracijos mokestis) nach CO₂', v:fmtE(reg), zero: reg === 0},
      keineJahr
    ],
    once: reg, yearly: 0, cur: 'EUR'
  };
}
