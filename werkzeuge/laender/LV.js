/* Lettland: keine Zulassungssteuer, jährliche Betriebssteuer nach CO2.
   1. Die Zulassungssteuer für Pkw (Gesetz „Par vieglo automobiļu un
      motociklu nodokli“) ist seit 1. 1. 2017 außer Kraft. Die
      Naturressourcensteuer von 110 € entfällt, wenn Hersteller oder Händler
      einem Altfahrzeug-Rücknahmesystem angehören — bei Neuwagen vom Händler
      der Regelfall; sie ist nicht eingerechnet.
   2. Betriebssteuer (transportlīdzekļa ekspluatācijas nodoklis, Gesetz
      Art. 4 Abs. 3, Sätze seit 1. 1. 2025, 2026 unverändert): fester
      Jahresbetrag nach WLTP-CO2 (Nachkommastellen abgeschnitten),
      +330 € bei Hubraum über 3.500 cm³. Hybride nach CO2, reine
      Elektroautos befreit (Art. 6 Abs. 1 Nr. 15). Die anteilige Zahlung im
      Zulassungsjahr ist nicht modelliert (volles Jahr). */
const LV_STUFEN = [[50, 0], [95, 12], [115, 39], [130, 72], [155, 99], [175, 126],
  [200, 147], [225, 186], [250, 225], [275, 285], [300, 351], [350, 471],
  [400, 642], [Infinity, 834]];

function taxLV(c){
  const keineZul = {k:'Zulassungssteuer — in Lettland abgeschafft', v:'0 €', zero:true};
  if(c.f === 'Elektro'){
    return {
      lines: [keineZul, {k:'Betriebssteuer — Elektroauto befreit', v:'0 €', zero:true}],
      once: 0, yearly: 0, cur: 'EUR'
    };
  }
  const g = Math.floor(c.co2);
  let jahr = LV_STUFEN.find(([bis]) => g <= bis)[1];
  const lines = [keineZul, {k:'Betriebssteuer (ekspluatācijas nodoklis) nach CO₂ pro Jahr', v:fmtE(jahr)}];
  if(c.cc > 3500){
    jahr += 330;
    lines.push({k:'Zuschlag für großen Hubraum pro Jahr', v:fmtE(330)});
  }
  return { lines, once: 0, yearly: jahr, cur: 'EUR' };
}
