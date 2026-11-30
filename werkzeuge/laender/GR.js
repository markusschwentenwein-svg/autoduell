/* Griechenland: Zulassungssteuer nach Preis und CO2, Kfz-Steuer nach CO2.
   1. Zulassungssteuer (τέλος ταξινόμησης, Art. 136 Ν. 5222/2025, früher
      Art. 121 Ν. 2960/2001): gestaffelt auf den Verkaufspreis vor Steuern —
      jeder Satz gilt nur für den Wertanteil in seiner Stufe (AADE Ε.2125/2020).
      Jeder Stufensatz wird mit dem CO2-Faktor (WLTP) multipliziert.
      Bemessungsgrundlage hier: Bruttopreis ÷ 1,24 (Annahme).
      Euro-Norm-Zuschläge gelten nur für alte Erstzulassungen — Neuwagen keiner.
      Hybride: 50 % Ermäßigung, bis 50 g CO2/km 75 % (Stand 2026; ab 2027
      einheitlich 50 %). Mildhybride ohne Ermäßigung (nicht geklärt).
      Elektroautos: befreit.
   2. Kfz-Steuer (τέλη κυκλοφορίας, Art. 55 Ν. 5177/2025, Tabelle III für
      Erstzulassungen ab 2021, WLTP): gesamter CO2-Wert × Satz der Stufe. */
const GR_STUFEN = [[14000, 0.04], [17000, 0.26], [20000, 0.53], [25000, 0.62], [30000, 0.71], [Infinity, 0.30]];
const GR_CO2_FAKTOR = [[130, 0.95], [156, 1.00], [182, 1.10], [208, 1.20], [234, 1.30], [260, 1.40], [325, 1.60], [Infinity, 2.00]];
const GR_KFZ = [[122, 0], [139, 0.64], [166, 0.70], [208, 0.85], [224, 1.87], [240, 2.20], [260, 2.50], [280, 2.70], [Infinity, 2.85]];
const GR_UST = 0.24;

function taxGR(c){
  if(c.f === 'Elektro'){
    return {
      lines: [{k:'Zulassungssteuer — Elektroauto befreit', v:'0 €', zero:true},
              {k:'Kfz-Steuer (τέλη κυκλοφορίας) pro Jahr', v:'0 €', zero:true}],
      once: 0, yearly: 0, cur: 'EUR'
    };
  }
  const wert = c.p / (1 + GR_UST);
  const faktor = GR_CO2_FAKTOR.find(([bis]) => c.co2 <= bis)[1];
  let zul = 0, unten = 0;
  for(const [bis, satz] of GR_STUFEN){
    if(wert <= unten) break;
    zul += (Math.min(wert, bis) - unten) * satz * faktor;
    unten = bis;
  }
  let k = 'Zulassungssteuer (τέλος ταξινόμησης)';
  if(c.f === 'Hybrid (Benzin)'){
    zul *= c.co2 <= 50 ? 0.25 : 0.50;
    k = 'Zulassungssteuer (τέλος ταξινόμησης), Hybrid ermäßigt';
  }
  const co2 = Math.round(c.co2);
  const jahr = co2 * GR_KFZ.find(([bis]) => co2 <= bis)[1];
  return {
    lines: [{k, v:fmtE(zul)},
            {k:'Kfz-Steuer (τέλη κυκλοφορίας) pro Jahr', v:fmtE(jahr), zero: jahr === 0}],
    once: zul, yearly: jahr, cur: 'EUR'
  };
}
