/* Irland: einmalig die Zulassungssteuer VRT (Kategorie A), jährlich die
   Kfz-Steuer (motor tax) nach CO2.
   1. VRT (Revenue, „Applying the tax", Sätze seit 1. 1. 2022): Prozentsatz
      des Marktpreises (OMSP) nach WLTP-CO2-Stufe, mindestens der
      Stufen-Mindestbetrag; 20 Stufen von 7 % (bis 50 g) bis 41 % (über 190 g).
      Als OMSP wird der eingegebene Bruttopreis genommen.
      Elektroautos: Entlastung bis 5.000 €, ab 40.000 € OMSP linear fallend
      auf 0 bei 50.000 €, höchstens die geschuldete VRT (verlängert bis
      31. 12. 2028). Plug-in-Hybride ohne Entlastung.
      Dazu kommt die NOx-Abgabe (5/15/25 € je mg/km, Deckel Benzin 600 €,
      Diesel 4.850 €) — die Seite kennt den NOx-Wert nicht, darum nur
      als Hinweiszeile.
   2. Motor tax für Erstzulassung ab 2021 nach WLTP-CO2: 120 € (Elektro)
      bis 2.400 € (über 225 g). */
const IE_VRT = [[50, 7, 140], [80, 9, 180], [85, 9.75, 195], [90, 10.5, 210],
  [95, 11.25, 225], [100, 12, 240], [105, 12.75, 255], [110, 13.5, 270],
  [115, 15.25, 305], [120, 16, 320], [125, 16.75, 335], [130, 17.5, 350],
  [135, 19.25, 385], [140, 20, 400], [145, 21.5, 430], [150, 25, 500],
  [155, 27.5, 550], [170, 30, 600], [190, 35, 700], [Infinity, 41, 820]];
const IE_MOTORTAX = [[0, 120], [50, 140], [80, 150], [90, 160], [100, 170],
  [110, 180], [120, 190], [130, 200], [140, 210], [150, 270], [160, 280],
  [170, 420], [190, 600], [200, 790], [225, 1250], [Infinity, 2400]];
const IE_EV_ENTLASTUNG = {max: 5000, voll: 40000, null: 50000};

function taxIE(c){
  const elektro = c.f === 'Elektro';
  const co2 = elektro ? 0 : Math.max(0, c.co2);
  const [, satz, mindest] = IE_VRT.find(([bis]) => co2 <= bis);
  const vrt = Math.max(c.p * satz / 100, mindest);
  let entlastung = 0;
  if(elektro){
    const e = IE_EV_ENTLASTUNG;
    const anteil = c.p <= e.voll ? 1 : Math.max(0, (e.null - c.p) / (e.null - e.voll));
    entlastung = Math.min(vrt, e.max * anteil);
  }
  const jahr = IE_MOTORTAX.find(([bis]) => co2 <= bis)[1];
  const lines = [{k:'Zulassungssteuer VRT (nach CO₂, auf den Marktpreis)', v:fmtE(vrt)}];
  if(entlastung > 0) lines.push({k:'VRT-Entlastung für Elektroautos', v:'−' + fmtE(entlastung), zero: entlastung >= vrt});
  if(!elektro) lines.push({k:'NOx-Abgabe — hängt vom NOx-Wert ab, nicht eingerechnet', v:'—', muted:true});
  lines.push({k:'Kfz-Steuer (motor tax, nach CO₂) pro Jahr', v:fmtE(jahr)});
  return { lines, once: vrt - entlastung, yearly: jahr, cur: 'EUR' };
}
