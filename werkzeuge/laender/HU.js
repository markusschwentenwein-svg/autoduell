/* Ungarn: drei Abgaben, alle in Forint und nach kW bemessen.
   1. Registrierungssteuer (regisztrációs adó) bei der Erstzulassung —
      Stufen nach kW; ein Neuwagen mit Euro 6 oder ein Hybrid fällt in die
      günstigste Umweltspalte. Elektroautos (5E) sind befreit.
   2. Vermögenserwerbsabgabe (vagyonszerzési illeték) — Ft je kW nach
      Leistungsklasse, hier der Satz für Fahrzeuge bis drei Jahre.
   3. Kfz-Steuer (gépjárműadó) jährlich — 375 Ft je kW bis zum dritten Jahr
      nach dem Herstellungsjahr (Satz 2026, jährlich valorisiert).
   Elektroautos mit grünem Kennzeichen zahlen keine der drei Abgaben. */
const HU_REGADO = [[80, 47000], [100, 70500], [120, 94000], [140, 141000],
                   [180, 188000], [250, 282000], [Infinity, 423000]];
const HU_ILLETEK = [[40, 550], [80, 750], [120, 850], [Infinity, 950]];
const HU_GJA_JE_KW = 375;

function taxHU(c){
  const huf = x => x / WKURS.HUF;
  if(c.f === 'Elektro'){
    return {
      lines: [{k:'Elektroauto — Registrierungssteuer, Erwerbsabgabe und Kfz-Steuer entfallen', v:'0 €', zero:true}],
      once: 0, yearly: 0, cur: 'EUR'
    };
  }
  const regado  = huf(HU_REGADO.find(([bis]) => c.kw <= bis)[1]);
  const illetek = huf(c.kw * HU_ILLETEK.find(([bis]) => c.kw <= bis)[1]);
  const jahr    = huf(c.kw * HU_GJA_JE_KW);
  return {
    lines: [
      {k:'Registrierungssteuer (regisztrációs adó)', v:fmtE(regado)},
      {k:'Vermögenserwerbsabgabe bei der Zulassung', v:fmtE(illetek)},
      {k:'Kfz-Steuer (gépjárműadó) pro Jahr', v:fmtE(jahr)},
    ],
    once: regado + illetek, yearly: jahr, cur: 'EUR'
  };
}
