/* Rumänien: keine Zulassungssteuer, eine jährliche Kfz-Steuer in Lei.
   1. Zulassungssteuer: Die Umweltabgabe bei der Erstzulassung (timbru de
      mediu) ist seit 2017 abgeschafft; es bleiben nur Gebühren (Zertifikat,
      Kennzeichen, RAR), die in „zul“ stecken.
   2. Kfz-Steuer (impozit pe mijloacele de transport, Codul fiscal Art. 470
      in der Fassung Legea 239/2025 und OUG 78/2025), jährlich:
      angefangene 200 cm³ × Satz in Lei. Der Satz hängt von der Hubraum-
      stufe der gesamten Maschine und von der Euro-Norm ab; gerechnet wird
      die Spalte Euro 6. Hybride mit mehr als 50 g CO2/km haben eine eigene,
      etwas niedrigere Spalte. Plug-in-Hybride bis 50 g/km: Der Gemeinderat
      darf bis zu 30 % ermäßigen — Bukarest tut das; angewendet hier auf die
      Hybridspalte. Mildhybride nach der Euro-6-Spalte (Annahme).
      Elektroautos: pauschal 40 Lei im Jahr (Art. 470 Abs. 3¹).
      Gerechnet mit den Sätzen des Codul fiscal ohne örtlichen Zuschlag
      (Gemeinden dürfen erhöhen; für Bukarest widersprüchlich). */
const RO_STUFEN = [   // [bis cm³, Euro 6, Hybrid > 50 g/km] — Lei je angefangene 200 cm³
  [1600, 16.5, 16.2], [2000, 25.1, 24.6], [2600, 77.8, 76.3],
  [3000, 151.2, 149.8], [Infinity, 290.0, 275.5],
];
const RO_ELEKTRO_LEI = 40;
const RO_PHEV = {bis: 50, ermaessigung: 0.30};

function taxRO(c){
  const ron = x => x / WKURS.RON;
  const keineZul = {k:'Zulassungssteuer — in Rumänien abgeschafft', v:'0 €', zero:true};
  if(c.f === 'Elektro'){
    const jahr = ron(RO_ELEKTRO_LEI);
    return {
      lines: [keineZul, {k:'Kfz-Steuer (impozit auto) pro Jahr, Elektroauto pauschal', v:fmtE(jahr)}],
      once: 0, yearly: jahr, cur: 'EUR'
    };
  }
  const st = RO_STUFEN.find(([bis]) => c.cc <= bis);
  const einheiten = Math.ceil(Math.max(0, c.cc) / 200);
  const hybrid = c.f === 'Hybrid (Benzin)';
  let lei = einheiten * (hybrid ? st[2] : st[1]);
  let k = 'Kfz-Steuer (impozit auto) pro Jahr';
  if(hybrid && c.co2 <= RO_PHEV.bis){
    lei *= 1 - RO_PHEV.ermaessigung;
    k = 'Kfz-Steuer (impozit auto) pro Jahr, Plug-in-Hybrid ermäßigt';
  }
  const jahr = ron(lei);
  return {
    lines: [keineZul, {k, v:fmtE(jahr)}],
    once: 0, yearly: jahr, cur: 'EUR'
  };
}
