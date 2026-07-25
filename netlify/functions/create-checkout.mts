/* Paket-ID (siehe PLANS in index.html) -> Stripe Product-ID */
const PRODUCTS: Record<string, string> = {
  pb: 'prod_Ux5893rdUiEoue', // Privat · Basis-Inserat
  pp: 'prod_Ux57j4Qdp0cNZG', // Privat · Plus-Inserat
  hb: 'prod_Ux58zUwWKfHysE', // Händler · Business
  hp: 'prod_Ux587fbF5KexUr', // Händler · Pro
  so: 'prod_Ux59JclM6RK3K4', // Reichweite · Social Boost
}

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 })
  }

  const secretKey = Netlify.env.get('STRIPE_SECRET_KEY')
  if (!secretKey) {
    return Response.json({ error: 'Stripe ist serverseitig noch nicht konfiguriert (STRIPE_SECRET_KEY fehlt).' }, { status: 500 })
  }

  let paket: string | undefined
  try {
    const body = await req.json()
    paket = body?.paket
  } catch {
    return Response.json({ error: 'Ungültige Anfrage.' }, { status: 400 })
  }

  const productId = paket ? PRODUCTS[paket] : undefined
  if (!productId) {
    return Response.json({ error: 'Unbekanntes Paket.' }, { status: 400 })
  }

  const auth = { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' }

  try {
    const priceRes = await fetch(
      `https://api.stripe.com/v1/prices?product=${encodeURIComponent(productId)}&active=true&limit=1`,
      { headers: auth },
    )
    const priceData = await priceRes.json()
    if (!priceRes.ok || !priceData.data?.length) {
      return Response.json({ error: 'Für dieses Paket ist bei Stripe kein aktiver Preis hinterlegt.' }, { status: 502 })
    }
    const price = priceData.data[0]
    const mode = price.type === 'recurring' ? 'subscription' : 'payment'

    const origin = new URL(req.url).origin
    const params = new URLSearchParams({
      mode,
      'line_items[0][price]': price.id,
      'line_items[0][quantity]': '1',
      success_url: `${origin}/?bezahlt=1`,
      cancel_url: `${origin}/?abbruch=1`,
    })

    const sessionRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: auth,
      body: params,
    })
    const session = await sessionRes.json()
    if (!sessionRes.ok || !session.url) {
      return Response.json({ error: session.error?.message || 'Checkout-Session konnte nicht erstellt werden.' }, { status: 502 })
    }

    return Response.json({ url: session.url })
  } catch (err) {
    return Response.json({ error: 'Verbindung zu Stripe fehlgeschlagen.' }, { status: 502 })
  }
}
