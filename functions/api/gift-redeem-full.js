// Checkout: an order fully paid by a gift credit (no card payment). Takes it off the balance and sends the order emails.
import { findGift, spendGift } from '../_lib/gift-ledger.js';
import { checkOrder } from '../_lib/price-check.js';
import { send, shell, P, box, money, esc } from '../_lib/gift-credit.js';

export async function onRequestPost(context) {
  const env = context.env;
  try {
    const b = await context.request.json();
    const chk = checkOrder(b); // cg-pricecheck
    if (chk.error) return json({ ok: false, error: chk.error }, 400);
    const price = chk.cents / 100;
    const c = b.customer || {};
    if (!(price > 0) || !c.email || !c.address || !c.address.line1) return json({ ok: false, error: 'Please fill in your contact and shipping details.' }, 400);
    if (Array.isArray(b.gifts) && b.gifts.length) return json({ ok: false, error: 'Gift credits cannot be used to buy new gift credits.' }, 400);
    const g = await findGift(env, b.giftCode);
    if (!g || g.balance + 0.005 < price) return json({ ok: false, error: 'This gift credit does not cover the full order. Please refresh the page and try again.' }, 400);
    const name = [c.firstName, c.lastName].filter(Boolean).join(' ');
    const ref = 'GC-' + Date.now().toString(36).toUpperCase();
    const res = await spendGift(env, g.code, price, 'order ' + ref);
    if (!res) return json({ ok: false, error: 'This gift credit does not cover the full order. Please refresh the page and try again.' }, 400);

    const a = c.address;
    const ship = [name, a.line1, a.line2, a.city, a.state, a.postal_code, a.country].filter(Boolean).join(', ');
    const items = String(b.productName || 'Fine jewelry').slice(0, 400);
    const FROM = env.FROM_EMAIL || 'nelly@nellycreativestudios.com';
    if (env.RESEND_API_KEY) {
      await send(env, {
        from: `Nelly Creative Studios Website <${FROM}>`, to: [FROM], reply_to: c.email,
        subject: `New order (paid by gift credit): ${items} — ${money(price)}`,
        text: `New order on nellycreativestudios.com, paid in full by gift credit.\n\nOrder reference: ${ref}\nItems: ${items}\nTotal: ${money(price)}\nGift credit: ${g.code} (balance left ${money(res.left)})\nCustomer: ${name}\nEmail: ${c.email}\nPhone: ${c.phone || 'n/a'}\nShipping: ${ship}\n\nNo card payment was taken. The gift credit's original payment in Stripe: ${res.src}`,
      });
      await send(env, {
        from: `Nelly Creative Studios <${FROM}>`, to: [c.email], reply_to: FROM,
        subject: 'Order confirmed — Nelly Creative Studios',
        html: shell('Order Confirmed', `<p style="font-size:22px;color:#0A0A0A;margin:0 0 24px">Hi ${esc(c.firstName || name || 'there')},</p>` +
          P("Thank you for your order. We're preparing it and will be in touch shortly with next steps.") +
          box(`${esc(items)}<br>${money(price)}, paid with gift credit ${esc(g.code)}<br>Balance left on your gift credit: ${money(res.left)}<br><span style="color:#777">Shipping to: ${esc(ship)}</span><br><span style="color:#777">Order reference: ${ref}</span>`) +
          P('Questions about your order? Just reply to this email.')),
      });
    }
    return json({ ok: true, ref, left: res.left });
  } catch (e) {
    return json({ ok: false, error: 'Something went wrong. Please email nelly@nellycreativestudios.com.' }, 500);
  }
}
export async function onRequestOptions() { return new Response('', { status: 200, headers: hdr() }); }
function hdr() { return { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' }; }
function json(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: hdr() }); }
