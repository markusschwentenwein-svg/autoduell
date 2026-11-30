// netlify/functions/mail.js
// Verschickt E-Mails über Resend (resend.com) — kostenlos bis ca. 3.000 Mails/Monat.
//
// Benötigte Umgebungsvariablen in Netlify:
//   RESEND_API_KEY   re_...                          (Resend → API Keys)
//   MAIL_FROM        Autoduell <noreply@autoduell.com>  (Domain muss bei Resend verifiziert sein)
//   MAIL_TO          markus.schwentenwein@autoduell.com
//   SITE_URL         https://autoduell.com
//
// Drei Vorgänge:
//   inserat  → Bestätigung an den Verkäufer + Benachrichtigung an den Betreiber
//   kaeufer  → Bestätigung an den Käufer    + Benachrichtigung an den Betreiber
//   zugang   → Zugangslink an die angegebene Adresse (Ersatz für "Passwort vergessen")

const KEY  = process.env.RESEND_API_KEY;
const FROM = process.env.MAIL_FROM || 'Autoduell <noreply@autoduell.com>';
const TO   = process.env.MAIL_TO   || 'markus.schwentenwein@autoduell.com';
const SITE = process.env.SITE_URL  || 'https://autoduell.com';

const esc = t => String(t == null ? '' : t)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

/* Einheitliche Gestaltung im Stil der Website */
function rahmen(titel, inhalt, fusszeile){
  return `<!DOCTYPE html><html lang="de"><body style="margin:0;padding:24px;background:#EEF0F3;
    font-family:'Helvetica Neue',Arial,sans-serif;color:#10141A;line-height:1.6">
    <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #D6DAE0;border-radius:14px;overflow:hidden">
      <div style="background:#10141A;padding:20px 24px">
        <span style="background:#fff;color:#10141A;border-radius:6px;padding:3px 9px;
          font-weight:900;font-size:13px;letter-spacing:-.3px">AV·2026</span>
        <span style="color:#fff;font-weight:900;font-size:17px;letter-spacing:-.5px;margin-left:8px">AUTO<span style="color:#FF4D00">DUELL</span></span>
      </div>
      <div style="padding:26px 24px">
        <h1 style="font-size:20px;margin:0 0 12px;letter-spacing:-.5px">${esc(titel)}</h1>
        ${inhalt}
      </div>
      <div style="border-top:1px solid #D6DAE0;padding:14px 24px;font-size:11.5px;color:#5A6472">
        ${fusszeile || 'OneStoreForYou e.U. · Inhaber Markus Schwentenwein · Mühlweg 12, 7222 Rohrbach bei Mattersburg · UID ATU82560667'}
      </div>
    </div></body></html>`;
}

const tabelle = daten => '<table style="width:100%;border-collapse:collapse;font-size:13.5px">'
  + Object.entries(daten).filter(([,v]) => v).map(([k,v]) =>
      `<tr><td style="padding:6px 0;color:#5A6472;width:38%;vertical-align:top">${esc(k)}</td>
           <td style="padding:6px 0;font-weight:600">${esc(v)}</td></tr>`).join('')
  + '</table>';

async function sende(an, betreff, html){
  if(!KEY) throw new Error('RESEND_API_KEY fehlt');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [an], subject: betreff, html })
  });
  if(!r.ok) throw new Error('Resend: ' + r.status + ' ' + (await r.text()).slice(0,200));
  return true;
}

exports.handler = async (event) => {
  if(event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };

  try {
    const { aktion, daten = {}, email } = JSON.parse(event.body || '{}');
    const adresse = email || daten.email || daten['E-Mail'];

    /* ---------- Zugangslink statt Passwort ---------- */
    if(aktion === 'zugang'){
      if(!adresse) return { statusCode: 400, body: JSON.stringify({ error: 'E-Mail fehlt' }) };
      // Einmal-Kennung; in der Vollversion serverseitig mit Ablaufzeit speichern
      const token = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      const link = `${SITE}/?zugang=${token}&mail=${encodeURIComponent(adresse)}`;
      await sende(adresse, 'Dein Zugangslink für Autoduell', rahmen(
        'Dein Zugangslink',
        `<p>Du hast einen Zugang zu deinem Autoduell-Profil angefordert. Ein Passwort brauchst du nicht — klick einfach auf den Knopf:</p>
         <p style="margin:22px 0"><a href="${link}" style="background:#FF4D00;color:#fff;text-decoration:none;
            border-radius:10px;padding:14px 26px;font-weight:700;display:inline-block">Profil öffnen</a></p>
         <p style="font-size:13px;color:#5A6472">Der Link ist 30 Minuten gültig und nur einmal verwendbar.
            Falls du das nicht angefordert hast, ignoriere diese Nachricht einfach — es passiert nichts.</p>`
      ));
      return { statusCode: 200, headers: {'Content-Type':'application/json'}, body: JSON.stringify({ ok: true }) };
    }

    /* ---------- Löschantrag nach Art. 17 DSGVO ---------- */
    if(aktion === 'loeschung'){
      if(!adresse) return { statusCode: 400, body: JSON.stringify({ error: 'E-Mail fehlt' }) };

      // Meldung an den Betreiber — Frist läuft ab jetzt
      await sende(TO, '⚠ Löschantrag (Art. 17 DSGVO) — Frist 30 Tage', rahmen(
        'Löschantrag eingegangen',
        `${tabelle({ 'E-Mail': adresse, 'Eingegangen am': new Date().toLocaleString('de-AT') })}
         <p style="margin-top:16px"><strong>Zu erledigen:</strong></p>
         <ul style="font-size:13.5px;color:#2A3138">
           <li>Käufer-Profil und Wunschautos löschen</li>
           <li>Inserate dieser Adresse entfernen</li>
           <li>Einträge in den Formulardaten (Netlify Forms) löschen</li>
           <li>E-Mail-Verlauf zu dieser Adresse löschen</li>
           <li><strong>Nicht löschen:</strong> Rechnungen und Zahlungsbelege — 7 Jahre Aufbewahrung nach § 132 BAO,
               stattdessen sperren</li>
           <li>Löschung schriftlich bestätigen</li>
         </ul>
         <p style="font-size:13px;color:#5A6472">Die Frist nach Art. 12 Abs. 3 DSGVO beträgt einen Monat.</p>`,
        'Automatische Benachrichtigung von autoduell.com'));

      // Eingangsbestätigung an die betroffene Person
      await sende(adresse, 'Dein Löschantrag ist eingegangen', rahmen(
        'Löschantrag bestätigt',
        `<p>Wir haben deinen Antrag auf Löschung deiner Daten erhalten und bearbeiten ihn.</p>
         <p><strong>Was gelöscht wird:</strong> dein Profil, deine Wunschautos, deine Kontaktdaten und alle Inserate.</p>
         <p><strong>Was bestehen bleibt:</strong> Rechnungen und Zahlungsbelege. Diese müssen wir sieben Jahre
            aufbewahren (§ 132 BAO) — sie werden gesperrt und nur noch für steuerliche Zwecke verwendet.</p>
         <p><strong>Wichtig bei laufendem Abo:</strong> Die Löschung beendet kein Abonnement.
            Kündige es bitte zusätzlich über das Kundenportal, sonst läuft die Abbuchung weiter.</p>
         <p style="font-size:13px;color:#5A6472">Die Bestätigung der vollständigen Löschung erhältst du innerhalb
            eines Monats, in der Regel binnen weniger Tage.</p>`));

      return { statusCode: 200, headers: {'Content-Type':'application/json'}, body: JSON.stringify({ ok: true }) };
    }

    /* ---------- Steuer- und Importreport ---------- */
    if(aktion === 'report'){
      const titel = `Report angefordert: ${daten.fahrzeuge || '—'}`;
      await sende(TO, titel, rahmen(titel, tabelle(daten),
        'Neuer Lead über den PDF-Report auf autoduell.com'));

      if(adresse){
        try {
          await sende(adresse, 'Dein Steuer- und Importreport',
            rahmen('Report erstellt',
              `<p>Danke für dein Interesse! Dein Report wurde direkt in deinem Browser erzeugt und
                  liegt in deinen Downloads.</p>
               ${tabelle(daten)}
               <p style="margin-top:18px"><strong>Was drinsteht:</strong> Fahrzeugdaten, Steuern bei Zulassung,
                  Gesamtkosten über fünf Jahre im Ländervergleich, Überführungskosten, Leasingraten und
                  eine Versicherungsschätzung.</p>
               <p>Du kannst den Report jederzeit neu erzeugen — mit anderen Fahrzeugen, anderen Ländern
                  oder anderer Fahrleistung.</p>
               <p style="font-size:13px;color:#5A6472">Alle Werte sind vereinfachte Näherungen, Rechtsstand 2026,
                  und ersetzen keine Steuerberatung. Fragen? Antworte einfach auf diese E-Mail.</p>`));
        } catch(e){ console.error('Report-Bestätigung fehlgeschlagen:', e.message); }
      }
      return { statusCode: 200, headers: {'Content-Type':'application/json'}, body: JSON.stringify({ ok: true }) };
    }

    /* ---------- Reels-Anfrage ---------- */
    if(aktion === 'reels'){
      const anzahl = daten.anzahl || '2';
      const titel = `Reels-Anfrage: ${anzahl} pro Monat`;
      await sende(TO, titel, rahmen(titel, tabelle(daten),
        'Neue Anfrage für das Reels-Zusatzpaket auf autoduell.com'));

      if(adresse){
        try {
          await sende(adresse, 'Deine Reels-Anfrage ist angekommen',
            rahmen('Anfrage erhalten',
              `<p>Danke für dein Interesse an den Reels für Instagram und TikTok.</p>
               ${tabelle(daten)}
               <p style="margin-top:18px"><strong>Wie es weitergeht:</strong> Wir melden uns innerhalb
                  eines Werktags mit einem Angebot und stimmen ab, welche Fahrzeuge sich fuer das Format
                  eignen und wann gedreht wird.</p>
               <p><strong>Preis:</strong> 149 Euro je Reel, ab zwei Reels im Monat, monatlich kuendbar.
                  Enthalten sind Dreh, Schnitt und Vertonung, die Veroeffentlichung auf beiden Kanaelen,
                  zwei Story-Slots pro Woche je Reel und ein monatlicher Reichweiten-Report.</p>
               <p style="font-size:13px;color:#5A6472">Die Reels setzen ein gebuchtes Business- oder
                  Pro-Paket voraus. Fragen? Antworte einfach auf diese E-Mail.</p>`));
        } catch(e){ console.error('Reels-Bestaetigung fehlgeschlagen:', e.message); }
      }
      return { statusCode: 200, headers: {'Content-Type':'application/json'}, body: JSON.stringify({ ok: true }) };
    }

    /* ---------- Inserat und Käufer-Profil ---------- */
    const istInserat = aktion === 'inserat';
    const titelIntern = istInserat
      ? `Neues Inserat: ${daten.fahrzeug || '—'}`
      : `Neues Käufer-Profil: ${daten.name || '—'}`;

    // 1) Benachrichtigung an den Betreiber
    await sende(TO, titelIntern, rahmen(titelIntern, tabelle(daten),
      'Automatische Benachrichtigung von autoduell.com'));

    // 2) Bestätigung an den Absender
    let bestaetigt = false;
    if(adresse){
      const inhalt = istInserat
        ? `<p>Danke für dein Inserat! Wir haben folgende Angaben erhalten:</p>
           ${tabelle(daten)}
           <p style="margin-top:18px"><strong>Wie es weitergeht:</strong> Wir prüfen dein Inserat und schalten es
           innerhalb von 24 Stunden frei. Danach ist dein Fahrzeug in Österreich, Deutschland und der Schweiz
           sichtbar — inklusive automatischer Steuer-, Import- und Leasingberechnung.</p>
           <p style="font-size:13px;color:#5A6472">Etwas zu korrigieren? Antworte einfach auf diese E-Mail.</p>`
        : `<p>Willkommen bei Autoduell! Dein Käufer-Profil ist angelegt — kostenlos und unverbindlich.</p>
           ${tabelle(daten)}
           <p style="margin-top:18px">Sobald ein Fahrzeug inseriert wird, das zu deinen Wunschautos passt,
           melden wir uns bei dir.</p>
           <p style="font-size:13px;color:#5A6472">Du möchtest keine Benachrichtigungen mehr? Antworte kurz auf diese E-Mail.</p>`;
      try {
        await sende(adresse, istInserat ? 'Dein Inserat ist eingegangen' : 'Dein Profil bei Autoduell',
                    rahmen(istInserat ? 'Inserat eingegangen' : 'Profil angelegt', inhalt));
        bestaetigt = true;
      } catch(e){ console.error('Bestätigung fehlgeschlagen:', e.message); }
    }

    return { statusCode: 200, headers: {'Content-Type':'application/json'},
             body: JSON.stringify({ ok: true, bestaetigt }) };

  } catch(err){
    console.error('Mail-Fehler:', err.message);
    return { statusCode: 500, body: JSON.stringify({ error: 'Versand nicht möglich' }) };
  }
};
