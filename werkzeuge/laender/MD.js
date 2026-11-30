/* Moldau: Akzise bei der Einfuhr, Zollverfahrensgebühr, jährliche
   Straßenbenutzungsgebühr — Beträge in Lei.
   1. Akzise (Codul fiscal Titlul IV, Anexa nr. 2, Stand 2026): Hubraum ×
      Lei-Satz je cm³ der Hubraumstufe, Spalte Alter 0–2 Jahre. Elektro
      befreit, Plug-in-Hybrid −50 %, Vollhybrid −25 %, Mildhybrid ohne
      Ermäßigung. „Hybrid (Benzin)“ bis 50 g/km gilt als Plug-in.
   2. Zollverfahrensgebühr 0,4 % des Zollwerts, höchstens 1.800 €. Zollwert
      = Bruttopreis ÷ 1,20 angenommen (Kauf ohne Mehrwertsteuer im Ausland).
      Die Mehrwertsteuer auf eingeführte Pkw ist für Privatpersonen 2026
      ausgesetzt; Zoll bei Einfuhr aus der EU nicht modelliert.
   3. Taxa pentru folosirea drumurilor (Titlul IX, Anexa nr. 1): Satz der
      Hubraumstufe × gesamter Hubraum; Elektro seit 2026 nach Gesamtmasse
      (Gesamtmasse ≈ Leergewicht + 450 kg angenommen). Hybride nach Hubraum.
   Luxuszuschlag (Zollwert ab 600.000 Lei, 2–10 %) nicht eingerechnet —
   Bemessungsgrundlage in den Quellen unklar. Entwurf 2027 (+10 %, Akzise
   auch für Elektro) nicht beschlossen. */
const MD_AKZISE_BENZIN = [[1000, 9.56], [1500, 12.23], [2000, 18.90], [3000, 31.14], [Infinity, 55.60]];
const MD_AKZISE_DIESEL = [[1500, 12.23], [2500, 31.14], [Infinity, 55.60]];
const MD_DRUM_CC = [[2000, 0.60], [3000, 0.90], [4000, 1.20], [5000, 1.50], [Infinity, 1.80]];
const MD_DRUM_KG = [[1500, 0.60], [2500, 0.90], [3500, 1.20], [4500, 1.50], [Infinity, 1.80]];
const MD_ZUSCHLAG_KG = 450;

function taxMD(c){
  const mdl = x => x / WKURS.MDL;
  const lines = [];
  let akzise = 0;
  if(c.f === 'Elektro'){
    lines.push({k:'Elektroauto — Akzise bei der Einfuhr entfällt', v:'0 €', zero:true});
  } else {
    const tabelle = c.f.startsWith('Diesel') ? MD_AKZISE_DIESEL : MD_AKZISE_BENZIN;
    let faktor = 1;
    if(c.f === 'Hybrid (Benzin)') faktor = c.co2 <= 50 ? 0.5 : 0.75;
    akzise = mdl(c.cc * tabelle.find(([bis]) => c.cc <= bis)[1] * faktor);
    lines.push({k:'Akzise bei der Einfuhr (acciza) nach Hubraum', v:fmtE(akzise)});
    if(faktor === 0.5) lines.push({k:'Ermäßigung für Plug-in-Hybride eingerechnet', v:'—', zero:true});
    if(faktor === 0.75) lines.push({k:'Ermäßigung für Vollhybride eingerechnet', v:'—', zero:true});
  }
  const gebuehr = Math.min(c.p / 1.20 * 0.004, 1800);
  lines.push({k:'Zollverfahrensgebühr (taxa procedurală vamală)', v:fmtE(gebuehr)});
  let jahr;
  if(c.f === 'Elektro'){
    const kg = (c.kg || 0) + MD_ZUSCHLAG_KG;
    jahr = mdl(kg * MD_DRUM_KG.find(([bis]) => kg <= bis)[1]);
    lines.push({k:'Straßenbenutzungsgebühr (taxa de drum) pro Jahr nach Gesamtmasse', v:fmtE(jahr)});
  } else {
    jahr = mdl(c.cc * MD_DRUM_CC.find(([bis]) => c.cc <= bis)[1]);
    lines.push({k:'Straßenbenutzungsgebühr (taxa de drum) pro Jahr nach Hubraum', v:fmtE(jahr)});
  }
  lines.push({k:'Luxuszuschlag für teure Fahrzeuge — nicht eingerechnet', v:'—', zero:true});
  return {lines, once: akzise + gebuehr, yearly: jahr, cur:'EUR'};
}
