/* Albanien: für einen Neuwagen fallen in den ersten Jahren kaum Abgaben an.
   1. Jahressteuer für Gebrauchtfahrzeuge (TVMP, Ligji 9975/2008 „Për taksat
      kombëtare“): Hubraum × Altersfaktor × Satz je Kraftstoff (Benzin 10,
      Diesel 12,5 Lek/cm³, seit 2013). Fahrzeuge bis drei Jahre sind befreit,
      Elektroautos ebenfalls; befreite Fahrzeuge zahlen nur die Servicegebühr
      von 200 Lek im Jahr (DPSHTRR). Ab dem vierten Jahr nicht modelliert.
   2. Luxusfahrzeuge (Pkw bis 6+1 Sitze mit Hubraum ab 3.000 cm³ oder Wert ab
      5.000.000 Lek): einmalig TRML 70.000 Lek, jährlich TVML 21.000 Lek.
      Wert = Bruttopreis angenommen; gilt hier für jede Antriebsart.
   Entwurf ab 2027 (TVMP etwa doppelt, Elektro 15.000 Lek, TVML 40.000 Lek)
   ist nicht beschlossen und nicht eingerechnet. */
const AL_SERVICE = 200;          // Lek je Jahr, befreite Fahrzeuge
const AL_TRML = 70000;           // Lek einmalig, Luxusfahrzeug
const AL_TVML = 21000;           // Lek je Jahr, Luxusfahrzeug
const AL_LUXUS_CC = 3000, AL_LUXUS_WERT = 5000000;

function taxAL(c){
  const all = x => x / WKURS.ALL;
  const lines = [];
  if(c.f === 'Elektro')
    lines.push({k:'Elektroauto — Jahressteuer (TVMP) entfällt', v:'0 €', zero:true});
  else
    lines.push({k:'Jahressteuer für Gebrauchtfahrzeuge (TVMP) — in den ersten drei Jahren befreit', v:'0 €', zero:true});
  const service = all(AL_SERVICE);
  lines.push({k:'Servicegebühr für befreite Fahrzeuge pro Jahr', v:fmtE(service)});
  const luxus = (c.cc || 0) >= AL_LUXUS_CC || c.p * WKURS.ALL >= AL_LUXUS_WERT;
  let once = 0, yearly = service;
  if(luxus){
    once = all(AL_TRML);
    yearly += all(AL_TVML);
    lines.push({k:'Luxus-Zulassungssteuer (TRML)', v:fmtE(once)});
    lines.push({k:'Luxus-Jahressteuer (TVML)', v:fmtE(all(AL_TVML))});
  } else {
    lines.push({k:'Kein Luxusfahrzeug — keine Luxussteuern', v:'0 €', zero:true});
  }
  if(c.f !== 'Elektro')
    lines.push({k:'Ab dem vierten Jahr: TVMP nach Hubraum, Alter und Kraftstoff (nicht eingerechnet)', v:'—', zero:true});
  return {lines, once, yearly, cur:'EUR'};
}
