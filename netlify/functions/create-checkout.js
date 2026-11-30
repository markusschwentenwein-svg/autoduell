// netlify/functions/create-checkout.js
// Erzeugt eine Stripe-Checkout-Session. Läuft auf Netlifys Server,
// NICHT im Browser — deshalb darf hier der geheime Schlüssel stehen.

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Pakete mit den Produkt-IDs aus dem Stripe-Konto OneStoreForYou (Live, 30.11.2026),
// Preise wie auf der Website.
// betrag = Bruttopreis in Cent (die Preise auf der Website sind inkl. 20 % USt.).
const PAKETE = {
  pb: { produkt: 'prod_VirqrDImwtbFjC', betrag: 1990, name: 'Basis-Inserat', abo: false },
  pp: { produkt: 'prod_Virqo9pOAjiaGX', betrag: 3490, name: 'Plus-Inserat',  abo: false },
  hs: { produkt: 'prod_VirtWhKBCEWKub', betrag: 1990, name: 'Start',         abo: true  },
  hb: { produkt: 'prod_VirqoiN8dxUR9H', betrag: 3990, name: 'Business',      abo: true  },
  hp: { produkt: 'prod_VirrS2NG72PkcQ', betrag: 7990, name: 'Pro',           abo: true  },
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { paket, email, sprache } = JSON.parse(event.body || '{}');
    const cfg = PAKETE[paket];

    if (!cfg) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Unbekanntes Paket' }) };
    }

    const origin = event.headers.origin || 'https://autoduell.com';
    const lang = ['de', 'en', 'fr', 'it'].includes(sprache) ? sprache : 'de';

    const session = await stripe.checkout.sessions.create({
      mode: cfg.abo ? 'subscription' : 'payment',

      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'eur',
          product: cfg.produkt,
          unit_amount: cfg.betrag,
          // Bruttopreise — Stripe rechnet die Umsatzsteuer heraus
          tax_behavior: 'inclusive',
          ...(cfg.abo ? { recurring: { interval: 'month' } } : {}),
        },
      }],

      customer_email: email || undefined,
      locale: lang,

      success_url: `${origin}/danke.html?session_id={CHECKOUT_SESSION_ID}&lang=${lang}&paket=${paket}`,
      cancel_url: `${origin}/?abbruch=1#preise`,

      // Österreichische Rechnungsanforderungen
      // Stripe Tax ist im Konto noch nicht eingerichtet (Firmensitz + Registrierung AT fehlen).
      // Danach wieder einschalten: automatic_tax: { enabled: true },
      billing_address_collection: 'required',
      tax_id_collection: { enabled: true },     // UID-Eingabe für Firmenkunden

      metadata: { paket, paketname: cfg.name },
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: session.url }),
    };
  } catch (err) {
    console.error('Stripe-Fehler:', err.message);
    // Fehlerart und -code (ohne Schlüssel oder Kundendaten) für die Fehlersuche mitgeben
    return { statusCode: 500, body: JSON.stringify({
      error: 'Zahlung konnte nicht gestartet werden',
      art: err.type || null, code: err.code || null,
    }) };
  }
};
