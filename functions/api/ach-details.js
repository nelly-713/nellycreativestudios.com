// cg-ach: before a bank (ACH) payment, store the shipping address and receipt email on the PaymentIntent,
// so the order emails include them. Only works with the payment's own client secret.
export async function onRequestPost(context) {
  const KEY = context.env.STRIPE_SECRET_KEY;
  const json = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
  try {
    const body = await context.request.json();
    const secret = String(body.clientSecret || '');
    const m = secret.match(/^(pi_[A-Za-z0-9]+)_secret_[A-Za-z0-9]+$/);
    if (!KEY || !m) return json({ ok: false }, 400);
    const auth = { 'Authorization': 'Bearer ' + KEY };
    const pi = await (await fetch('https://api.stripe.com/v1/payment_intents/' + m[1], { headers: auth })).json();
    if (!pi || pi.client_secret !== secret) return json({ ok: false }, 403);
    if (!['requires_payment_method', 'requires_confirmation', 'requires_action'].includes(pi.status)) return json({ ok: false }, 409);
    const p = new URLSearchParams();
    const email = String(body.receipt_email || '').slice(0, 200);
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) p.set('receipt_email', email);
    const sh = body.shipping;
    if (sh && sh.address && sh.address.line1) {
      const c = (v) => String(v || '').slice(0, 200);
      p.set('shipping[name]', c(sh.name));
      if (sh.phone) p.set('shipping[phone]', c(sh.phone));
      ['line1', 'line2', 'city', 'state', 'postal_code', 'country'].forEach((k) => { if (sh.address[k]) p.set('shipping[address][' + k + ']', c(sh.address[k])); });
    }
    p.set('metadata[pay_by_bank]', '1');
    const r = await fetch('https://api.stripe.com/v1/payment_intents/' + m[1], {
      method: 'POST', headers: { ...auth, 'Content-Type': 'application/x-www-form-urlencoded' }, body: p.toString() });
    return json({ ok: r.ok }, r.ok ? 200 : 502);
  } catch (e) {
    return json({ ok: false }, 400);
  }
}
