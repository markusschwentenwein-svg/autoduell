# Betrieb von autoduell.com

Interne Notizen (nicht öffentlich, liegt außerhalb von `site/`).

## Veröffentlichung

- Netlify veröffentlicht aus dem Repository `markusschwentenwein-svg/autoduell` (Branch `main`).
  Das ältere Repository `autoduell.com` ist nur noch Archiv – Änderungen hier machen.
- Jeder Push bzw. zusammengeführte Pull Request auf `main` wird automatisch
  veröffentlicht. Veröffentlicht wird nur der Ordner `site/` (siehe `netlify.toml`).
- Keine Uploads mehr per Drag & Drop – sonst weichen Live-Seite und Repository voneinander ab.

## Händler-Anmeldung (KlickTipp)

- Seite: `site/haendler.html` → https://autoduell.com/haendler
- KlickTipp-Konto 1299200, Double-Opt-in-Prozess „autoduell Händler – Gratis-Testmonat“ (ID 415624)
- Absender: „Markus von Autoduell“ <markus.schwentenwein@autoduell.com>, Domain autoduell.com per DKIM verifiziert
- Datenschutzerklärung (in `site/index.html`, `LEGAL.datenschutz`) nennt KlickTipp als Auftragsverarbeiter.
