/* Ukraine: vollständig hinterlegt.
   Belegt und eingerechnet:
   1. Abgabe zur Rentenversicherung bei der ersten Zulassung in der Ukraine
      (hsc.gov.ua, pfu.gov.ua, Stand 1. 1. 2026): 3 % bis 549.120 UAH,
      4 % bis 965.120 UAH, darüber 5 % des Fahrzeugwerts ohne
      Mehrwertsteuer (hier Bruttopreis ÷ 1,20). Reine Elektroautos befreit;
      Hybride zahlen.
   2. Transportsteuer 25.000 UAH pro Jahr für Pkw bis fünf Jahre mit einem
      durchschnittlichen Marktwert über 375 Mindestlöhnen (2026:
      3.242.625 UAH). Maßgeblich ist die Liste des Wirtschaftsministeriums —
      hier ersatzweise der Bruttopreis.
   3. Einfuhr (Stand 2026-11-18): Akzise nach Steuergesetzbuch
      Art. 215.3.5¹ = Basissatz × Hubraum/1000 × Alterskoeffizient (Neuwagen
      1); Basissatz Benzin und Hybride 50 € bis 3.000 cm³, 100 € darüber,
      Diesel 75 € bis 3.500 cm³, 150 € darüber (zir.tax.gov.ua,
      kr.tax.gov.ua). Darauf 20 % Mehrwertsteuer (Bemessung Zollwert + Zoll
      + Akzise). Zoll 0 % bei EU-Ursprung mit EUR.1 (Assoziierungsabkommen,
      2026), sonst 10 % — hier EU-Ursprung angenommen.
   4. Elektroautos: Akzise 1 € je kWh Batteriekapazität (zir.tax.gov.ua,
      customs.gov.ua), Zoll 0 %, darauf 20 % Mehrwertsteuer — die Befreiung
      ist am 1. 1. 2026 ausgelaufen (Gesetz 4698-IX, tax.gov.ua). Ob brutto
      oder nutzbar zählt, regelt das Gesetz nicht; gerechnet wird mit der
      Bruttokapazität aus den Fahrzeugdaten (Feld bat, ev-database.org). */
const UA_RENTE = [[549120, 0.03], [965120, 0.04], [Infinity, 0.05]];
const UA_TRANSPORT_AB = 3242625, UA_TRANSPORT = 25000;

function taxUA(c){
  const uah = x => x / WKURS.UAH;
  const lines = [{k:'Zoll — EU-Ursprung nach Assoziierungsabkommen', v:'0 €', zero:true}];
  let einmal = 0;
  if(c.f === 'Elektro'){
    if(c.bat){
      const akzise = c.bat, mwst = akzise * 0.20;   /* 1 € je kWh */
      lines.push({k:'Akzise bei der Einfuhr nach Batteriekapazität', v:fmtE(akzise)});
      lines.push({k:'Mehrwertsteuer auf die Akzise', v:fmtE(mwst)});
      einmal = akzise + mwst;
    } else {
      lines.push({k:'Elektroauto — Akzise nach Batteriekapazität (Kapazität unbekannt)', v:'—'});
    }
    lines.push({k:'Elektroauto — Abgabe zur Rentenversicherung entfällt', v:'0 €', zero:true});
  } else {
    const basis = c.f.startsWith('Diesel') ? (c.cc <= 3500 ? 75 : 150) : (c.cc <= 3000 ? 50 : 100);
    const akzise = basis * c.cc / 1000;
    const mwst = akzise * 0.20;
    lines.push({k:'Akzise bei der Einfuhr nach Hubraum', v:fmtE(akzise)});
    lines.push({k:'Mehrwertsteuer auf die Akzise', v:fmtE(mwst)});
    const wert = c.p / 1.20 * WKURS.UAH;
    const rente = uah(wert * UA_RENTE.find(([bis]) => wert <= bis)[1]);
    lines.push({k:'Abgabe zur Rentenversicherung bei der Erstzulassung', v:fmtE(rente)});
    einmal = akzise + mwst + rente;
  }
  let jahr = 0;
  if(c.p * WKURS.UAH > UA_TRANSPORT_AB){
    jahr = uah(UA_TRANSPORT);
    lines.push({k:'Transportsteuer für teure Fahrzeuge pro Jahr', v:fmtE(jahr)});
  } else {
    lines.push({k:'Transportsteuer — nur für teure Fahrzeuge', v:'0 €', zero:true});
  }
  return {lines, once: einmal, yearly: jahr, cur:'EUR', unvollstaendig: c.f === 'Elektro' && !c.bat};
}
