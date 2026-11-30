/* Malta: Zulassungssteuer nach CO2 und Länge, jährliche Gebühr nach CO2.
   1. Registration tax (Cap. 368, Second Schedule, Category AA, WLTP, seit
      2021; Act III of 2026 ändert für M1 nichts):
        Steuer = CO2 × RV × x %  +  Länge [mm] × RV × y %
      x % nach CO2-Stufe (Benzin und Diesel gleich), y % nach Längenstufe.
      RV = Rechnungswert ohne VAT (Art. 9(1), SOPV 02 Abschn. 2.3 / 19.2) —
      hier Bruttopreis ÷ 1,18; die Steuer kommt zum Preis hinzu, auf sie
      fällt keine VAT. Kein Euro-Zuschlag für Neuwagen, kein Mindestbetrag.
      Die Fahrzeugdaten der Seite enthalten keine Länge: Sie wird nach der
      Karosserieform angenommen (MT_LAENGE, Richtwerte).
   2. Hybride ohne Stecker und Mildhybride: CO2-Wert um 30 % gekürzt
      (Second Schedule (5), SOPV 02 13.6) — für Steuer und Jahresgebühr.
      Elektro und Plug-in ab 50 km elektrischer Reichweite (Category J):
      0 %; Jahresgebühr 0 € in den ersten fünf Jahren (Fourth Schedule
      Item 11). „Hybrid (Benzin)“ bis 50 g/km gilt hier als Plug-in.
   3. Circulation licence fee (Fourth Schedule Item 1B, WLTP, ab 2021):
      Betrag der Jahre 0–4 nach CO2-Stufe; danach steigt sie jährlich
      (nicht modelliert). Anteilige Gebühr im Zulassungsjahr nicht belegt. */
const MT_X = [[120, 0.040], [140, 0.045], [150, 0.050], [160, 0.060],
  [190, 0.070], [230, 0.100], [260, 0.110], [Infinity, 0.143]];      // % je g/km
const MT_Y = [[3450, 0.0020], [3640, 0.0022], [3770, 0.0024], [4030, 0.0026],
  [4370, 0.0028], [4570, 0.0030], [4770, 0.0032], [Infinity, 0.0034]]; // % je mm
const MT_JAHR = [[125, 100], [175, 125], [200, 140], [225, 160], [250, 205],
  [275, 275], [300, 375], [Infinity, 525]];
const MT_LAENGE = {Kleinwagen: 4000, Kompakt: 4350, Limousine: 4800, Kombi: 4700,
  SUV: 4500, Van: 4700, Sportwagen: 4500, Cabrio: 4300, Pickup: 5300};
const MT_UST = 0.18;

function taxMT(c){
  const plugin = c.f === 'Elektro' || (c.f === 'Hybrid (Benzin)' && c.co2 <= 50);
  if(plugin){
    return {
      lines: [
        {k:'Zulassungssteuer — Elektroauto und Plug-in-Hybrid befreit', v:'0 €', zero:true},
        {k:'Jährliche Zulassungsgebühr — Elektroauto und Plug-in-Hybrid befreit', v:'0 €', zero:true}
      ],
      once: 0, yearly: 0, cur: 'EUR'
    };
  }
  const hybrid = c.f === 'Hybrid (Benzin)' || /Mildhybrid/.test(c.f);
  const g = Math.ceil(hybrid ? c.co2 * 0.7 : c.co2);
  const rv = c.p / (1 + MT_UST);
  const laenge = MT_LAENGE[c.bd] || 4500;
  const x = MT_X.find(([bis]) => g <= bis)[1];
  const y = MT_Y.find(([bis]) => laenge <= bis)[1];
  const co2Teil = Math.round(g * rv * x) / 100;
  const laengeTeil = Math.round(laenge * rv * y) / 100;
  const jahr = MT_JAHR.find(([bis]) => g <= bis)[1];
  const lines = [
    {k:'Zulassungssteuer (registration tax), CO₂-Anteil', v:fmtE(co2Teil)},
    {k:'Zulassungssteuer, Längenanteil (Länge nach Karosserieform angenommen)', v:fmtE(laengeTeil)},
    {k:'Jährliche Zulassungsgebühr (circulation licence) nach CO₂', v:fmtE(jahr)}
  ];
  if(hybrid) lines.push({k:'Hybrid: gekürzter CO₂-Wert eingerechnet', v:'—', zero:true});
  return { lines, once: Math.round((co2Teil + laengeTeil) * 100) / 100, yearly: jahr, cur: 'EUR' };
}
