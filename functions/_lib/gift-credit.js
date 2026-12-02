// Gift credits: after a successful payment, make a code and a PDF certificate for each gift credit
// in the order, email them, and record the codes on the Stripe payment so they can be looked up later.
import { giftCertificatePdf, toBase64, giftCode } from './gift-pdf.js';
import { spendGift, stripeApi } from './gift-ledger.js';

export const money = (n) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const esc = (s) => String(s || '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function readGifts(meta) {
  const n = parseInt(meta.gift_count || '0', 10) || 0;
  const out = [];
  for (let i = 1; i <= n; i++) {
    try { out.push(JSON.parse(meta['gift_' + i] || '{}')); } catch (e) { /* skip a damaged entry */ }
  }
  return out.filter((g) => g && g.a > 0);
}

export function shell(title, inner) {
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#F5F5F0;font-family:Georgia,serif"><table width="100%" cellpadding="0" cellspacing="0" style="background:#F5F5F0;padding:40px 20px"><tr><td align="center"><table width="560" cellpadding="0" cellspacing="0" style="background:#FFFFFF;max-width:560px;width:100%"><tr><td style="background:#0A0A0A;padding:32px 40px;text-align:center"><p style="font-family:Georgia,serif;font-size:13px;letter-spacing:0.3em;text-transform:uppercase;color:#B8962E;margin:0">Nelly Creative Studios</p></td></tr><tr><td style="padding:48px 40px 32px"><p style="font-size:13px;letter-spacing:0.2em;text-transform:uppercase;color:#B8962E;margin:0 0 16px;font-family:Arial,sans-serif">${esc(title)}</p>${inner}</td></tr><tr><td style="background:#F5F5F0;padding:24px 40px;text-align:center;border-top:1px solid #E8E8E8"><p style="font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#999;margin:0;font-family:Arial,sans-serif">Nelly Creative Studios · Handmade Fine Jewelry · Manhattan</p></td></tr></table></td></tr></table></body></html>`;
}
export const P = (s) => `<p style="font-size:15px;line-height:1.9;color:#555;margin:0 0 20px;font-family:Arial,sans-serif">${s}</p>`;
export const box = (rows) => `<table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E8E8E8;margin:8px 0 28px"><tr><td style="padding:22px 24px;font-family:Arial,sans-serif;font-size:14px;line-height:1.9;color:#333">${rows}</td></tr></table>`;

export async function send(env, msg) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(msg),
  });
  if (!r.ok) console.log('Gift credit email failed:', await r.text());
  return r.ok;
}

async function stripe(env, path, form) {
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    method: form ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form ? new URLSearchParams(form) : undefined,
  });
  return r.json();
}

export async function handleGiftCredits(pi, env) {
  const gifts = readGifts(pi.metadata || {});
  if (!gifts.length) return;
  if (!env.RESEND_API_KEY) { console.log('RESEND_API_KEY not set: gift credit emails not sent'); return; }

  // Stripe can deliver the same event more than once: only send the certificates the first time
  if (env.STRIPE_SECRET_KEY) {
    const fresh = await stripe(env, 'payment_intents/' + pi.id);
    if (fresh && fresh.metadata && fresh.metadata.gift_sent === '1') return;
  }

  const FROM = env.FROM_EMAIL || 'nelly@nellycreativestudios.com';

  // never issue more credit than was actually paid
  const paid = (pi.amount_received || pi.amount || 0) / 100;
  const total = gifts.reduce((s, g) => s + Number(g.a), 0);
  if (total > paid + 0.01) {
    await send(env, { from: `Nelly Creative Studios Website <${FROM}>`, to: [FROM],
      subject: 'Gift credit NOT issued: please check this order',
      text: `A payment of ${money(paid)} asked for gift credits totalling ${money(total)}, which is more than was paid, so no certificate was sent.\nStripe payment: ${pi.id}` });
    return;
  }
  const buyerEmail = pi.receipt_email || (pi.metadata && pi.metadata.customerEmail) || '';
  const buyerName = (pi.shipping && pi.shipping.name) || '';
  const ship = pi.shipping && pi.shipping.address;
  const shipLine = ship ? [pi.shipping.name, ship.line1, ship.line2, ship.city, ship.state, ship.postal_code, ship.country].filter(Boolean).join(', ') : '';
  const issued = new Date((pi.created || Date.now() / 1000) * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });

  const record = { gift_sent: '1' };
  let i = 0;
  for (const g of gifts) {
    i++;
    const code = await giftCode(pi.id, i);
    record['gift_code_' + i] = code;
    record['gift_balance_' + i] = String(g.a);
    const amount = money(g.a);
    const pdf = toBase64(giftCertificatePdf({ amount, to: g.t, from: g.f, message: g.m, code, issued }));
    const attachment = [{ filename: `Nelly-Creative-Studios-Gift-Credit-${code}.pdf`, content: pdf }];
    const details = box(`<strong>${amount}</strong> gift credit${g.t ? ' for ' + esc(g.t) : ''}<br>Code: <strong style="letter-spacing:0.08em">${code}</strong>${g.m ? '<br><em style="color:#777">&ldquo;' + esc(g.m) + '&rdquo;</em>' : ''}`);
    const redeem = P('It can be used toward any piece, ready to ship or bespoke. To redeem, enter the code at checkout on <a href="https://nellycreativestudios.com/pages/boutique" style="color:#B8962E">nellycreativestudios.com</a>, or bring it to an appointment in our Manhattan studio. Any unused balance stays on the code, and it never expires.');

    let deliveryNote = 'The certificate is attached as a PDF, ready to forward or print.';
    if (g.d === 'them' && g.e) deliveryNote = `We have also emailed the certificate to ${esc(g.e)}. A copy is attached for you.`;
    if (g.d === 'card') deliveryNote = `Nelly will print the certificate on card stock and mail it${shipLine ? ' to ' + esc(shipLine) : ''} within 1&ndash;3 business days. A PDF copy is attached for you.`;

    if (buyerEmail) {
      await send(env, {
        from: `Nelly Creative Studios <${FROM}>`, to: [buyerEmail], reply_to: FROM,
        subject: `Your gift credit${g.t ? ' for ' + g.t : ''}: Nelly Creative Studios`,
        html: shell('Gift Credit', `<p style="font-size:22px;color:#0A0A0A;margin:0 0 24px">Thank you${buyerName ? ', ' + esc(buyerName.split(' ')[0]) : ''}</p>` + P(deliveryNote) + details + redeem),
        attachments: attachment,
      });
    }
    if (g.d === 'them' && g.e) {
      await send(env, {
        from: `Nelly Creative Studios <${FROM}>`, to: [g.e], reply_to: FROM,
        subject: `${g.f || 'Someone special'} sent you a gift from Nelly Creative Studios`,
        html: shell('A Gift For You', `<p style="font-size:22px;color:#0A0A0A;margin:0 0 24px">${g.t ? 'Dear ' + esc(g.t) + ',' : 'Hello,'}</p>` + P(`${esc(g.f || 'Someone special')} has given you a gift credit for handmade fine jewelry from Nelly Creative Studios. Your certificate is attached.`) + details + redeem),
        attachments: attachment,
      });
    }
    await send(env, {
      from: `Nelly Creative Studios Website <${FROM}>`, to: [FROM], reply_to: buyerEmail || FROM,
      subject: `Gift credit sold: ${amount}, ${code}${g.d === 'card' ? ' (PRINT AND MAIL)' : ''}`,
      text: `A gift credit was purchased.\n\nCode: ${code}\nAmount: ${amount}\nFor: ${g.t || 'n/a'}\nFrom: ${g.f || 'n/a'}\nMessage: ${g.m || 'n/a'}\n` +
            `Delivery: ${g.d === 'card' ? 'PRINTED CARD, please print the attached PDF and mail it to: ' + (shipLine || 'see the order') : g.d === 'them' ? 'emailed to the recipient at ' + g.e : 'emailed to the buyer'}\n` +
            `Buyer: ${buyerName || 'n/a'} <${buyerEmail || 'n/a'}>\nStripe payment: ${pi.id}\n\nKeep this email: it is your record of the code and balance.`,
      attachments: attachment,
    });
  }
  if (env.STRIPE_SECRET_KEY) {
    const form = {};
    for (const k in record) form['metadata[' + k + ']'] = record[k];
    await stripe(env, 'payment_intents/' + pi.id, form);
  }
}

// A card payment that used a gift credit for part of the price: take the credit off the code's balance (once)
export async function handleRedemption(pi, env) {
  const meta = pi.metadata || {};
  if (!meta.redeem_code || !env.STRIPE_SECRET_KEY) return;
  const fresh = await stripeApi(env, 'payment_intents/' + pi.id);
  if (fresh && fresh.metadata && fresh.metadata.redeem_done === '1') return;
  const amt = parseFloat(meta.redeem_amount) || 0;
  const FROM = env.FROM_EMAIL || 'nelly@nellycreativestudios.com';
  const res = await spendGift(env, meta.redeem_code, amt, 'order ' + pi.id);
  await stripeApi(env, 'payment_intents/' + pi.id, { 'metadata[redeem_done]': '1' });
  if (!env.RESEND_API_KEY) return;
  const buyer = pi.receipt_email || '';
  await send(env, {
    from: `Nelly Creative Studios Website <${FROM}>`, to: [FROM], reply_to: buyer || FROM,
    subject: res ? `Gift credit used: ${meta.redeem_code}, ${money(amt)}` : `CHECK: gift credit ${meta.redeem_code} did not have enough balance`,
    text: res
      ? `Gift credit ${meta.redeem_code} paid ${money(amt)} of an order.\nCard payment: ${money((pi.amount_received || pi.amount) / 100)}\nBalance left on the code: ${money(res.left)}\nOrder: ${meta.productName || ''}\nStripe payment: ${pi.id}`
      : `An order used gift credit ${meta.redeem_code} for ${money(amt)}, but the code no longer had that much left (it may have been used twice at the same time).\nPlease check the code in Stripe and collect the difference from the customer.\nOrder: ${meta.productName || ''}\nStripe payment: ${pi.id}`,
  });
}
