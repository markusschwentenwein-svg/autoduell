/* Spanien (Festland, Region Madrid): eine einmalige und eine jährliche Abgabe.
   1. Zulassungssteuer IEDMT (impuesto especial sobre determinados medios de
      transporte, Ley 38/1992 art. 70) bei der Erstzulassung — Prozentsatz
      auf den Preis ohne IVA (IVA-Bemessungsgrundlage, die IEDMT selbst
      gehört nicht dazu, LIVA art. 78.Dos.4º). Stufen nach amtlichem CO2
      (WLTP): bis 120 g/km 0 %, über 120 bis unter 160 g/km 4,75 %,
      160 bis unter 200 g/km 9,75 %, ab 200 g/km 14,75 % (staatliche Sätze
      Península; Madrid ohne eigenen Satz). Elektroautos (nur ein Motor, kein
      Verbrenner) 0 %; Hybride allein nach ihrem CO2-Wert.
   2. Kfz-Steuer IVTM (impuesto sobre vehículos de tracción mecánica) —
      Gemeindesteuer nach Steuer-PS (caballos fiscales), hier Tarif der
      Stadt Madrid 2026. Steuer-PS: Verbrenner 0,08 × (Hubraum je Zylinder)^0,6
      × Zylinderzahl (RGV Anexo V; Zylinderzahl aus dem Hubraum geschätzt),
      Elektro kW / 5,152 (mit Nennleistung statt Dauerleistung — Obergrenze).
      Madrid ermäßigt ab Zulassung 2026 um 75 %: Etikett CERO (Elektro,
      Plug-in-Hybrid) unbefristet, Etikett ECO (Mildhybrid) sechs Jahre.
      Im Zulassungsjahr wird quartalsweise anteilig erhoben — hier ein volles Jahr. */
const ES_MADRID_IVTM = [[8, 20], [12, 59], [16, 129], [20, 179], [Infinity, 224]];  // [unter CVF, Euro]
const ES_ERMAESSIGUNG = 0.75;

function esIedmtSatz(co2){
  if(co2 <= 120) return 0;
  if(co2 < 160) return 0.0475;
  if(co2 < 200) return 0.0975;
  return 0.1475;
}

function esSteuerPS(c){
  if(c.f === 'Elektro') return c.kw / 5.152;
  const zyl = c.cc <= 1300 ? 3 : c.cc <= 2600 ? 4 : c.cc <= 3800 ? 6 : 8;
  return 0.08 * Math.pow(c.cc / zyl, 0.6) * zyl;
}

function taxES(c){
  const netto = c.p / 1.21;
  const satz = c.f === 'Elektro' ? 0 : esIedmtSatz(c.co2);
  const iedmt = netto * satz;
  const cvf = esSteuerPS(c);
  let ivtm = ES_MADRID_IVTM.find(([unter]) => cvf < unter)[1];
  let ivtmText = 'Kfz-Steuer (IVTM), Tarif Madrid, pro Jahr';
  if(c.f === 'Elektro' || c.f === 'Hybrid (Benzin)'){
    ivtm *= 1 - ES_ERMAESSIGUNG;
    ivtmText = 'Kfz-Steuer (IVTM), Madrid, ermäßigt für Etikett CERO, pro Jahr';
  } else if(c.f.includes('Mildhybrid')){
    ivtm *= 1 - ES_ERMAESSIGUNG;
    ivtmText = 'Kfz-Steuer (IVTM), Madrid, ermäßigt für Etikett ECO (befristet), pro Jahr';
  }
  return {
    lines: [
      {k:'Zulassungssteuer (impuesto de matriculación)', v:fmtE(iedmt), zero: iedmt === 0},
      {k:ivtmText, v:fmtE(ivtm)},
    ],
    once: iedmt, yearly: ivtm, cur: 'EUR'
  };
}
