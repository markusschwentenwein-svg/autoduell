/* Tschechien: keine Zulassungssteuer, keine laufende Steuer für Pkw.
   Die Ökogebühr fällt nur unter Euro 3 an — alle Fahrzeuge im Bestand
   erfüllen Euro 6. Die Straßensteuer entfällt für Pkw (M1) seit
   1. 1. 2022, auch bei betrieblicher Nutzung. */
function taxCZ(c){
  return {
    lines: [
      {k:'Zulassungssteuer in Tschechien', v:'0 €', zero:true},
      {k:'Ökogebühr — nur unter Euro 3', v:'0 €', zero:true},
      {k:'Straßensteuer — Pkw seit 2022 befreit', v:'0 €', zero:true},
    ],
    once: 0, yearly: 0, cur: 'EUR'
  };
}
