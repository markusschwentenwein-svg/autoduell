/* Slowakei: eine einmalige Abgabe, keine laufende Steuer für Privatfahrzeuge.
   1. Registrierungsgebühr (registračný poplatok, Zákon 145/1995 Z. z.,
      Sadzobník položka 65) bei der Erstzulassung: Grundbetrag nach kW-Stufe
      (Obergrenze jeweils einschließlich) × ökologischer Koeffizient, mindestens
      33 €. Neuwagen mit Euro 6d oder neuer: 0,40. Plug-in-Hybride: 0,20.
      Mildhybride rechnen wie Benziner/Diesel. Elektroautos: fest 33 €.
      Gilt in dieser Form seit 1. 7. 2023 (Alterskoeffizient entfallen).
   2. Kfz-Steuer (daň z motorových vozidiel, Zákon 361/2014 Z. z.) nur für
      Fahrzeuge, die unternehmerisch genutzt werden — privat 0 €.
   Kennzeichen und Zulassungsdokumente stecken in den Nebenkosten (zul). */
const SK_SADZBA = [[80, 33], [90, 60], [100, 90], [110, 120], [125, 200],
                   [140, 300], [155, 500], [170, 700], [210, 900], [Infinity, 1000]];
const SK_EKV_EURO6D = 0.40, SK_EKV_PHEV = 0.20, SK_MINDEST = 33;

function taxSK(c){
  let gebuehr, text;
  if(c.f === 'Elektro'){
    gebuehr = SK_MINDEST;
    text = 'Elektroauto — feste Registrierungsgebühr';
  } else {
    const ekv = c.f === 'Hybrid (Benzin)' ? SK_EKV_PHEV : SK_EKV_EURO6D;
    gebuehr = Math.max(SK_MINDEST, SK_SADZBA.find(([bis]) => c.kw <= bis)[1] * ekv);
    text = 'Registrierungsgebühr (registračný poplatok)';
  }
  return {
    lines: [
      {k:text, v:fmtE(gebuehr)},
      {k:'Kfz-Steuer — nur bei betrieblicher Nutzung', v:'0 €', zero:true},
    ],
    once: gebuehr, yearly: 0, cur: 'EUR'
  };
}
