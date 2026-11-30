// netlify/functions/create-checkout.js
// Erzeugt eine Stripe-Checkout-Session. Läuft auf Netlifys Server,
// NICHT im Browser — deshalb darf hier der geheime Schlüssel stehen.

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Deine Pakete mit den Produkt-IDs aus dem Stripe-Dashboard.
// betrag = Bruttopreis in Cent (die Preise auf der Website sind inkl. 20 % USt.).
const PAKETE = {
  pb: { produkt: 'prod_Ux57j4Qdp0cNZG', betrag:   490, name: 'Basis-Inserat', abo: true  },
  pp: { produkt: 'prod_Ux5893rdUiEoue', betrag:   990, name: 'Plus-Inserat',  abo: true  },
  hb: { produkt: 'prod_Ux58zUwWKfHysE', betrag:  2990, name: 'Business',      abo: true  },
  hp: { produkt: 'prod_Ux587fbF5KexUr', betrag:  7990, name: 'Pro',           abo: true  },
  so: { produkt: 'prod_Ux59JclM6RK3K4', betrag: 17980, name: 'Social Boost',  abo: true  },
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
      automatic_tax: { enabled: true },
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
    return { statusCode: 500, body: JSON.stringify({ error: 'Zahlung konnte nicht gestartet werden' }) };
  }
};
