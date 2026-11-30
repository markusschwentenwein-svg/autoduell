// netlify/functions/stripe-webhook.js
// Stripe meldet hier jede erfolgreiche Zahlung — auch bei Zahlungslinks.
// Daraufhin geht eine Bestätigungsmail an den Kunden und eine Meldung an dich.
//
// Umgebungsvariablen in Netlify:
//   STRIPE_SECRET_KEY      sk_live_… bzw. sk_test_…
//   STRIPE_WEBHOOK_SECRET  whsec_…   (aus dem Webhook-Endpunkt in Stripe)
//   RESEND_API_KEY         re_…
//   MAIL_FROM              Autoduell <noreply@autoduell.com>
//   MAIL_TO                markus.schwentenwein@autoduell.com
//   SITE_URL               https://autoduell.com

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const KEY  = process.env.RESEND_API_KEY;
const FROM = process.env.MAIL_FROM || 'Autoduell <noreply@autoduell.com>';
const TO   = process.env.MAIL_TO   || 'markus.schwentenwein@autoduell.com';
const SITE = process.env.SITE_URL  || 'https://autoduell.com';

/* Paketzuordnung für die Freischaltung.
   Zuerst über den Stripe-Zahlungslink (Konto OneStoreForYou, angelegt 30.11.2026),
   sonst über die Metadaten der Checkout-Sitzung (Netlify Function create-checkout). */
const NACH_LINK = {
  plink_1UhQAUE8VXNdBhT9WtSjozRY: { id:'pb', name:'Basis-Inserat' },   // 19,90 € einmalig
  plink_1UhQAVE8VXNdBhT9Zb11s0I8: { id:'pp', name:'Plus-Inserat' },    // 34,90 € einmalig
  plink_1UhQAVE8VXNdBhT9o46Debdy: { id:'hs', name:'Start' },           // 19,90 €/Monat
  plink_1UhQAWE8VXNdBhT9fsiQMjTP: { id:'hb', name:'Business' },        // 39,90 €/Monat
  plink_1UhQAXE8VXNdBhT9Vof2vmwA: { id:'hp', name:'Pro' },             // 79,90 €/Monat
  // 30 Tage gratis testen, danach monatlich (Händler-Willkommensserie in KlickTipp)
  plink_1UhRvZE8VXNdBhT994Z8gTNC: { id:'hs', name:'Start (30 Tage gratis)' },
  plink_1UhRvaE8VXNdBhT9XUjQWxOp: { id:'hb', name:'Business (30 Tage gratis)' },
  plink_1UhRvaE8VXNdBhT9Yv3vGd8u: { id:'hp', name:'Pro (30 Tage gratis)' },
};
const NAMEN = { pb:'Basis-Inserat', pp:'Plus-Inserat', hs:'Start', hb:'Business', hp:'Pro' };

const esc = t => String(t == null ? '' : t)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function rahmen(titel, inhalt){
  return `<!DOCTYPE html><html lang="de"><body style="margin:0;padding:24px;background:#EEF0F3;
    font-family:'Helvetica Neue',Arial,sans-serif;color:#10141A;line-height:1.6">
    <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #D6DAE0;border-radius:14px;overflow:hidden">
      <div style="background:#10141A;padding:20px 24px">
        <span style="background:#fff;color:#10141A;border-radius:6px;padding:3px 9px;
          font-weight:900;font-size:13px">AV·2026</span>
        <span style="color:#fff;font-weight:900;font-size:17px;letter-spacing:-.5px;margin-left:8px">AUTO<span style="color:#FF4D00">DUELL</span></span>
      </div>
      <div style="padding:26px 24px">
        <h1 style="font-size:20px;margin:0 0 12px;letter-spacing:-.5px">${esc(titel)}</h1>${inhalt}
      </div>
      <div style="border-top:1px solid #D6DAE0;padding:14px 24px;font-size:11.5px;color:#5A6472">
        OneStoreForYou e.U. · Inhaber Markus Schwentenwein · Mühlweg 12, 7222 Rohrbach bei Mattersburg ·
        UID ATU82560667 · <a href="${SITE}" style="color:#5A6472">autoduell.com</a>
      </div>
    </div></body></html>`;
}

async function sende(an, betreff, html){
  if(!KEY || !an) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method:'POST',
      headers:{ 'Authorization': `Bearer ${KEY}`, 'Content-Type':'application/json' },
      body: JSON.stringify({ from: FROM, to:[an], subject: betreff, html })
    });
    if(!r.ok) console.error('Resend:', r.status, (await r.text()).slice(0,200));
    return r.ok;
  } catch(e){ console.error('Mailversand:', e.message); return false; }
}

exports.handler = async (event) => {
  const signatur = event.headers['stripe-signature'];
  const roh = event.isBase64Encoded ? Buffer.from(event.body, 'base64') : event.body;

  let ereignis;
  try {
    ereignis = stripe.webhooks.constructEvent(roh, signatur, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Signatur ungültig:', err.message);
    return { statusCode: 400, body: `Webhook-Fehler: ${err.message}` };
  }

  try {
    switch (ereignis.type) {

      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
      case 'checkout.session.async_payment_failed': {
        const s = ereignis.data.object;
        const mail    = s.customer_details?.email || s.customer_email;
        const name    = s.customer_details?.name || '';
        const betrag  = s.amount_total;
        const paket   = NACH_LINK[s.payment_link] || (s.metadata?.paket ? { id:s.metadata.paket, name: NAMEN[s.metadata.paket] || s.metadata.paketname || 'Paket' } : { id:'', name:'Paket' });
        const summe   = (betrag/100).toLocaleString('de-AT',{minimumFractionDigits:2}) + ' ' + (s.currency||'eur').toUpperCase();
        const link    = `${SITE}/?freigeschaltet=1&paket=${paket.id}#inserieren`;
        const abo     = s.mode === 'subscription';
        const test    = s.payment_status === 'no_payment_required';   // 30 Tage gratis

        // SEPA-Lastschrift u. Ä.: Kauf abgeschlossen, Geld aber noch nicht da.
        // Freischaltung erst mit checkout.session.async_payment_succeeded.
        // (Testmonat: payment_status ist 'no_payment_required' – das gilt als erledigt.)
        if(ereignis.type === 'checkout.session.completed' && s.payment_status === 'unpaid'){
          await sende(TO, `Buchung, Zahlung ausstehend: ${paket.name} — ${summe}`, rahmen(
            'Neue Buchung – Zahlung noch ausstehend',
            `<p>Der Kunde hat eine verzögerte Zahlungsart gewählt (z. B. SEPA-Lastschrift).
                Die Bestätigung an den Kunden geht automatisch raus, sobald Stripe den Zahlungseingang meldet.</p>
             <p>Paket: <strong>${esc(paket.name)}</strong><br>Kunde: ${esc(name)} ${esc(mail||'')}<br>Session: ${esc(s.id)}</p>`));
          break;
        }
        if(ereignis.type === 'checkout.session.async_payment_failed'){
          await sende(TO, `Zahlung fehlgeschlagen: ${paket.name} — ${summe}`, rahmen(
            'Zahlung fehlgeschlagen',
            `<p>Die verzögerte Zahlung (z. B. SEPA-Lastschrift) ist fehlgeschlagen. Paket nicht freischalten.</p>
             <p>Paket: <strong>${esc(paket.name)}</strong><br>Kunde: ${esc(name)} ${esc(mail||'')}<br>Session: ${esc(s.id)}</p>`));
          break;
        }

        // Bestätigung an den Kunden
        await sende(mail, test ? 'Ihr Gratis-Testmonat bei Autoduell hat begonnen' : 'Zahlung bestätigt — dein Paket ist freigeschaltet', rahmen(
          'Vielen Dank für deine Buchung!',
          `<p>${name ? 'Hallo ' + esc(name) + ',' : 'Hallo,'} ${test ? 'Ihr Testmonat läuft ab sofort 30 Tage – bis dahin wird nichts abgebucht.' : 'deine Zahlung ist eingegangen.'}</p>
           <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin:14px 0">
             <tr><td style="padding:6px 0;color:#5A6472;width:38%">Paket</td><td style="padding:6px 0;font-weight:600">${esc(paket.name)}</td></tr>
             <tr><td style="padding:6px 0;color:#5A6472">Betrag</td><td style="padding:6px 0;font-weight:600">${esc(summe)}${abo ? ' pro Monat' : ' einmalig'}</td></tr>
             <tr><td style="padding:6px 0;color:#5A6472">Referenz</td><td style="padding:6px 0;font-weight:600">${esc(s.id)}</td></tr>
           </table>
           <p><strong>So geht es weiter:</strong> Über den Knopf unten öffnet sich das Inserats-Formular.
              Trage dein Fahrzeug ein — wir prüfen es und schalten es innerhalb von 24 Stunden frei.</p>
           <p style="margin:22px 0"><a href="${link}" style="background:#FF4D00;color:#fff;text-decoration:none;
              border-radius:10px;padding:14px 26px;font-weight:700;display:inline-block">Fahrzeug jetzt eintragen</a></p>
           <p style="font-size:13px;color:#5A6472">Die Rechnung erhältst du separat von Stripe.${abo ? `
              Dein Abo läuft monatlich und ist jederzeit zum Monatsende kündbar —
              formlos per Antwort auf diese E-Mail oder über das Kundenportal.` : ''}</p>`
        ));

        // Meldung an den Betreiber
        await sende(TO, `Neue Buchung: ${paket.name} — ${summe}`, rahmen(
          'Neue Buchung eingegangen',
          `<table style="width:100%;border-collapse:collapse;font-size:13.5px">
             <tr><td style="padding:6px 0;color:#5A6472;width:38%">Paket</td><td style="padding:6px 0;font-weight:600">${esc(paket.name)}</td></tr>
             <tr><td style="padding:6px 0;color:#5A6472">Betrag</td><td style="padding:6px 0;font-weight:600">${esc(summe)}</td></tr>
             <tr><td style="padding:6px 0;color:#5A6472">Kunde</td><td style="padding:6px 0;font-weight:600">${esc(name)} ${esc(mail||'')}</td></tr>
             <tr><td style="padding:6px 0;color:#5A6472">Session</td><td style="padding:6px 0;font-weight:600">${esc(s.id)}</td></tr>
           </table>`
        ));
        break;
      }

      case 'invoice.paid': {
        // Monatliche Verlängerung — nur intern vermerken, kein Spam an den Kunden
        const inv = ereignis.data.object;
        console.log('Abo verlängert:', inv.customer_email, (inv.amount_paid/100).toFixed(2), inv.currency);
        break;
      }

      case 'customer.subscription.deleted': {
        const ab = ereignis.data.object;
        await sende(TO, 'Abo gekündigt', rahmen('Ein Abo wurde beendet',
          `<p>Kunde: ${esc(ab.customer)}<br>Abo: ${esc(ab.id)}</p>
           <p>Das zugehörige Inserat sollte zum Ende des bezahlten Zeitraums offline genommen werden.</p>`));
        break;
      }
    }
  } catch (err) {
    console.error('Verarbeitung fehlgeschlagen:', err.message);
    // Trotzdem 200 zurückgeben, sonst stellt Stripe endlos erneut zu
  }

  return { statusCode: 200, body: JSON.stringify({ received: true }) };
};
