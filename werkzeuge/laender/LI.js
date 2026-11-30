/* Liechtenstein: jährliche Motorfahrzeugsteuer nach Gesamtgewicht, in Franken.
   Gesetz über die Motorfahrzeugsteuer (LR 641.51), Fassung 01.10.2019,
   Art. 12 Abs. 1 in der Fassung von LGBl. 2013 Nr. 431:
     a) bis 1 000 kg Gesamtgewicht: 114.10 Franken;
     b) von 1 001 bis 2 000 kg: 29.65 Franken pro 100 kg;
     c) ab 2 001 kg: 34.25 Franken pro 100 kg.
   Abs. 6: Gesamtgewicht auf die nächsten 100 kg aufgerundet.
   Art. 7 Abs. 2: Steuerbetrag auf ganze Franken gerundet.
   Gelesen wie der Wortlaut: der Satz der Stufe gilt für das ganze
   Gesamtgewicht (nicht gestaffelt) — im Plan als offener Punkt vermerkt.
   Das Gesamtgewicht ist wie bei der Schweiz über Leergewicht + 450 kg
   angenähert.
   Art. 4 Bst. d: Solar-, Elektro- und Hybridfahrzeuge sind befreit
   (Stand Dezember 2024 laut Regierung, Revision sistiert). Mildhybride
   sind hier wie Verbrenner gerechnet.
   Keine Zulassungssteuer; die schweizerische Automobilsteuer (4 %) und die
   MWST stecken wie bei der Schweiz im Bruttopreis. */
const LI_BIS1000 = 114.10, LI_STUFE_B = 29.65, LI_STUFE_C = 34.25;

function taxLI(c){
  const chf = x => x / WKURS.CHF;
  if(c.f === 'Elektro' || c.f === 'Hybrid (Benzin)'){
    return {
      lines: [{k:'Elektro- oder Hybridfahrzeug — Motorfahrzeugsteuer entfällt', v:'0 €', zero:true}],
      once: 0, yearly: 0, cur: 'EUR'
    };
  }
  const gg = Math.ceil((c.kg + 450) / 100) * 100;
  const betrag = gg <= 1000 ? LI_BIS1000
               : gg <= 2000 ? gg / 100 * LI_STUFE_B
               :              gg / 100 * LI_STUFE_C;
  const jahr = chf(Math.round(betrag));
  return {
    lines: [
      {k:'Motorfahrzeugsteuer nach Gesamtgewicht pro Jahr', v:fmtE(jahr)},
      {k:'Keine Zulassungssteuer — Automobilsteuer im Preis enthalten', v:'0 €', zero:true},
    ],
    once: 0, yearly: jahr, cur: 'EUR'
  };
}
