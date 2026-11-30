/* Vereinigtes Königreich: keine Zulassungssteuer, nur die Kfz-Steuer
   Vehicle Excise Duty (VED), in Pfund, Sätze ab 1. 4. 2026.
   1. Erstes Jahr (bei der Zulassung): Betrag nach CO2-Stufe, 0 g 10 £,
      bis 50 g 115 £ … über 255 g 5.690 £. Die Spalte gilt für Benzin,
      Hybride und Euro-6d-Diesel (RDE2); als Neuwagen mit Euro 6 wird
      Diesel nach dieser Spalte gerechnet.
   2. Ab dem zweiten Jahr Standardsatz 200 £ (auch Elektro).
   3. Zuschlag für teure Fahrzeuge (Expensive Car Supplement) 440 £ im
      zweiten bis sechsten Jahr, wenn der Listenpreis über 40.000 £ liegt,
      bei Elektroautos über 50.000 £. Als Listenpreis gilt der eingegebene
      Bruttopreis zum Kurs der Seite. */
const GB_ERSTES_JAHR = [[0, 10], [50, 115], [75, 135], [90, 280], [100, 365],
  [110, 405], [130, 455], [150, 560], [170, 1410], [190, 2270], [225, 3420],
  [255, 4850], [Infinity, 5690]];
const GB_STANDARD = 200;
const GB_ZUSCHLAG = {betrag: 440, grenze: 40000, grenzeElektro: 50000};

function taxGB(c){
  const gbp = x => x / WKURS.GBP;
  const elektro = c.f === 'Elektro';
  const co2 = elektro ? 0 : Math.max(0, c.co2);
  const erstes = GB_ERSTES_JAHR.find(([bis]) => co2 <= bis)[1];
  const listenpreis = c.p * WKURS.GBP;
  const grenze = elektro ? GB_ZUSCHLAG.grenzeElektro : GB_ZUSCHLAG.grenze;
  const zuschlag = listenpreis > grenze ? GB_ZUSCHLAG.betrag : 0;
  const lines = [
    {k:'Keine Zulassungssteuer im Vereinigten Königreich', v:'0 €', zero:true},
    {k:'Kfz-Steuer im ersten Jahr (VED, nach CO₂)', v:fmtE(gbp(erstes))},
    {k:'Kfz-Steuer ab dem zweiten Jahr pro Jahr (Standardsatz)', v:fmtE(gbp(GB_STANDARD))},
  ];
  if(zuschlag) lines.push({k:'Zuschlag für teure Fahrzeuge, zweites bis sechstes Jahr, pro Jahr', v:fmtE(gbp(zuschlag))});
  return { lines, once: gbp(erstes), yearly: gbp(GB_STANDARD + zuschlag), cur: 'EUR' };
}
