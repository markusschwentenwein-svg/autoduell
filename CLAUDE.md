# autoduell.com

Fahrzeug-Vergleichsportal mit Steuerrechnern für europäische Länder.
Betreiber: OneStoreForYou e.U. (Markus Schwentenwein), Österreich.
Arbeitssprache in Code-Kommentaren, Commits und Texten: **Deutsch**.

## Aufbau

```
site/                 ← wird von Netlify veröffentlicht, sonst nichts
  index.html          ← die ganze App: Markup, Stil, Skript, Wörterbücher (~700 KB)
  *.html, seiten.css  ← statische Ratgeberseiten
netlify/functions/    ← Mail, Stripe, Zähler, Monatsbericht
netlify.toml          ← publish = "site"
werkzeuge/            ← privat: Prüfen, Länder einfügen, Texte erzeugen
  laender/XX.json/.js ← Beschreibung und Steuerfunktion je Land
LAENDER-PLAN.md       ← Warteschlange der Länder, Stand je Land
```

Alles außerhalb von `site/` ist nicht öffentlich. **Niemals** Zugangsdaten,
Schlüssel oder interne Notizen nach `site/` legen.

## Ein Land hinzufügen

1. **Recherche.** Für das laufende Jahr: Zulassungssteuer, laufende
   Kfz-Steuer, Umsatzsteuersatz, Regeln für Elektro und Hybrid. Mindestens
   zwei unabhängige Quellen, amtliche bevorzugt (Steuerbehörde, Gesetz).
   Zahlen nie schätzen oder aus dem Gedächtnis übernehmen. Lässt sich eine
   Regel nicht belegen: `stufe:'import'` und eine Funktion wie `taxWB`, die
   „noch nicht hinterlegt" meldet — und das im Plan vermerken.
2. **Kraftstoffpreise** für EU-Länder aus dem EU Weekly Oil Bulletin
   (z. B. fuel-prices.eu/weekly), Strompreis als Richtwert.
3. **Beschreibung** `werkzeuge/laender/XX.json` und Steuerfunktion
   `werkzeuge/laender/XX.js` anlegen. Vorlagen: `CZ.*` (einfach),
   `HU.*` (mehrere Abgaben in Fremdwährung).
4. `node werkzeuge/land-einfuegen.cjs XX` — je Land einmal.
5. `node werkzeuge/laender-texte.cjs` — Aufzählungen, Länderzahl, JSON-LD.
6. **Prüfen** (muss bestehen):
   ```
   npm i --no-save --prefix /tmp/pruefwerkzeug playwright-core
   node werkzeuge/pruefen.cjs
   ```
7. `LAENDER-PLAN.md` aktualisieren: Status, Datum, Quellen, offene Punkte.

### Vertrag der Steuerfunktion

```js
function taxXX(c){            // c: {p, f, kw, co2, cc, kg, …}, p in Euro brutto
  return { lines:[{k:'Text', v:fmtE(betrag), zero?:true}],
           once: <Euro, einmalig>, yearly: <Euro, jährlich>, cur:'EUR' };
}
```

- Beträge in Landeswährung über `WKURS` umrechnen: `x / WKURS.HUF`.
- `c.f` ist `Benzin`, `Diesel`, `Elektro`, `Hybrid (Benzin)`,
  `Benzin (Mildhybrid)` oder `Diesel (Mildhybrid)`.
- Texte in `lines[].k` **ohne eingebaute Zahlen**, damit sie übersetzbar
  sind. Jeder neue Text braucht Übersetzungen in alle Sprachen aus `LANGS`
  außer Deutsch (en, fr, it, nl, pl, sr, mk, sq) — im Feld `uebersetzungen`.
- Gerechnet wird für ein Neufahrzeug mit Euro 6.

## Regeln

- **Keine neuen Oberflächensprachen** ohne ausdrücklichen Auftrag.
  Neue Länder bekommen `landsprache: "en"`.
- **Keine festen Länderzahlen** in Texten („elf Länder"). Die Zahl im
  Kopfbereich erzeugt `laender-texte.cjs`.
- Rechtstexte (Impressum, AGB, Datenschutz) sind deutsch und nicht
  länderbezogen — beim Hinzufügen von Ländern nicht anfassen.
- Tägliche, automatische Läufe pushen **nie auf `main`**. Sie arbeiten auf
  einem Zweig `laender/JJJJ-MM-TT` und öffnen einen Pull Request. Markus
  gibt frei.
- Besteht die Prüfung nicht und lässt sich das nicht sauber beheben:
  Pull Request als Entwurf öffnen, Fehler in der Beschreibung nennen.
