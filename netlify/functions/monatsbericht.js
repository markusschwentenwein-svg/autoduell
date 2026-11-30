// netlify/functions/monatsbericht.js
// Geplante Funktion: schickt am 1. jedes Monats um 06:10 Uhr den Bericht
// über den abgelaufenen Monat an den Betreiber. Die Zeitplanung steht in
// netlify.toml.
//
// Benötigte Umgebungsvariablen (dieselben wie bei mail.js):
//   RESEND_API_KEY, MAIL_FROM, MAIL_TO

const KEY  = process.env.RESEND_API_KEY;
const FROM = process.env.MAIL_FROM || 'Autoduell <noreply@autoduell.com>';
const TO   = process.env.MAIL_TO   || 'markus.schwentenwein@autoduell.com';

const esc = t => String(t == null ? '' : t)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

/* Vormonat in Wiener Zeit, als YYYY-MM */
function vormonat(){
  const jetzt = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Vienna' }));
  jetzt.setDate(1);
  jetzt.setMonth(jetzt.getMonth() - 1);
  return jetzt.getFullYear() + '-' + String(jetzt.getMonth() + 1).padStart(2, '0');
}

const MONATSNAME = ['Jänner','Februar','März','April','Mai','Juni',
                    'Juli','August','September','Oktober','November','Dezember'];

function lesbar(schluessel){
  const [jahr, monat] = schluessel.split('-');
  return MONATSNAME[+monat - 1] + ' ' + jahr;
}

async function sende(an, betreff, html){
  if(!KEY) throw new Error('RESEND_API_KEY fehlt');
  const antwort = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [an], subject: betreff, html }),
  });
  if(!antwort.ok) throw new Error('Resend ' + antwort.status + ': ' + await antwort.text());
}

function tabelle(zeilen){
  if(!zeilen.length){
    return '<p style="color:#5A6472">In diesem Monat wurde kein Fahrzeug aufgerufen.</p>';
  }
  const kopf = ['Fahrzeug','Aufrufe','Reports'].map(t =>
    `<th align="left" style="padding:7px 10px;border-bottom:2px solid #10141A;font-size:12px;
      letter-spacing:.06em;text-transform:uppercase">${t}</th>`).join('');
  const koerper = zeilen.map((z, i) =>
    `<tr style="background:${i % 2 ? '#F6F7F9' : '#fff'}">
       <td style="padding:7px 10px">${esc(z.name)}</td>
       <td style="padding:7px 10px;text-align:right;font-variant-numeric:tabular-nums">${z.ansicht}</td>
       <td style="padding:7px 10px;text-align:right;font-variant-numeric:tabular-nums">${z.report}</td>
     </tr>`).join('');
  return `<table style="width:100%;border-collapse:collapse;font-size:14px">
            <tr>${kopf}</tr>${koerper}</table>`;
}

exports.handler = async () => {
  const schluessel = vormonat();

  try {
    const { getStore } = await import('@netlify/blobs');
    const stand = (await getStore('zaehler').get(schluessel, { type: 'json' })) || {};

    const alle = Object.entries(stand).map(([name, w]) => ({
      name,
      ansicht: w.ansicht || 0,
      report:  w.report  || 0,
      anfrage: w.anfrage || 0,
    }));

    const anfragen  = alle.reduce((s, z) => s + z.anfrage, 0);
    const fahrzeuge = alle.filter(z => z.ansicht || z.report)
                          .sort((a, b) => (b.ansicht + b.report) - (a.ansicht + a.report));
    const aufrufe   = fahrzeuge.reduce((s, z) => s + z.ansicht, 0);
    const reports   = fahrzeuge.reduce((s, z) => s + z.report, 0);

    const html = `<!DOCTYPE html><html lang="de"><body style="margin:0;padding:24px;background:#EEF0F3;
      font-family:'Helvetica Neue',Arial,sans-serif;color:#10141A;line-height:1.6">
      <div style="max-width:620px;margin:0 auto;background:#fff;border:1px solid #D6DAE0;
                  border-radius:14px;overflow:hidden">
        <div style="background:#10141A;padding:20px 24px">
          <span style="background:#fff;color:#10141A;border-radius:6px;padding:3px 9px;
            font-weight:900;font-size:13px;letter-spacing:-.3px">AV·2026</span>
          <span style="color:#fff;margin-left:10px;font-weight:700">Monatsbericht</span>
        </div>
        <div style="padding:24px">
          <h2 style="margin:0 0 4px;font-size:21px">${lesbar(schluessel)}</h2>
          <p style="margin:0 0 20px;color:#5A6472">Aufrufe je Fahrzeug und eingegangene Anfragen.</p>

          <div style="display:block;margin-bottom:22px">
            <span style="display:inline-block;margin-right:26px">
              <strong style="font-size:26px">${aufrufe}</strong><br>
              <span style="font-size:12px;color:#5A6472;text-transform:uppercase;letter-spacing:.06em">Aufrufe</span></span>
            <span style="display:inline-block;margin-right:26px">
              <strong style="font-size:26px">${reports}</strong><br>
              <span style="font-size:12px;color:#5A6472;text-transform:uppercase;letter-spacing:.06em">Reports</span></span>
            <span style="display:inline-block">
              <strong style="font-size:26px">${anfragen}</strong><br>
              <span style="font-size:12px;color:#5A6472;text-transform:uppercase;letter-spacing:.06em">Anfragen</span></span>
          </div>

          ${tabelle(fahrzeuge.slice(0, 40))}

          <p style="margin-top:22px;font-size:13px;color:#5A6472">
            „Aufrufe" zählt, wie oft ein Fahrzeug in den Vergleich gelegt wurde,
            „Reports" wie oft es in einem erzeugten PDF-Report steckte. Je Seitenaufruf
            wird ein Fahrzeug höchstens einmal gezählt. Es werden keine personenbezogenen
            Daten erhoben.</p>
          <p style="margin-top:14px;font-size:13px;color:#5A6472">
            Für Händlerkunden kannst du die Zeilen ihrer Fahrzeuge herauskopieren —
            das ist der monatliche Bericht, der in den Paketen Business und Pro zugesagt ist.</p>
        </div>
      </div></body></html>`;

    await sende(TO, `Monatsbericht ${lesbar(schluessel)} — autoduell.com`, html);
    return { statusCode: 200, body: 'Bericht verschickt' };

  } catch(err){
    console.error('Monatsbericht:', err.message);
    return { statusCode: 500, body: 'Bericht fehlgeschlagen: ' + err.message };
  }
};
