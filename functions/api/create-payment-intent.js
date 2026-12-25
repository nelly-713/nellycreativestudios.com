import { checkOrder } from '../_lib/price-check.js';
import { findGift, normCode } from '../_lib/gift-ledger.js';

export async function onRequestPost(context) {
  const STRIPE_KEY = context.env.STRIPE_SECRET_KEY;
  const PUB_KEY = context.env.STRIPE_PUBLISHABLE_KEY || 'pk_live_ucH6dOk31p48GWrbuoXc5DPP00zEeuRwvD';

  if (!STRIPE_KEY) {
    return new Response(JSON.stringify({error: 'STRIPE_SECRET_KEY not configured'}), {status: 500, headers: cors()});
  }

  try {
    const body = await context.request.json();
    const chk = checkOrder(body); // cg-pricecheck
    if (chk.error) return new Response(JSON.stringify({error: chk.error}), {status: 400, headers: cors()});
    let amount = chk.cents;

    if (!amount || amount < 50) {
      return new Response(JSON.stringify({error: 'Invalid amount'}), {status: 400, headers: cors()});
    }

    // cg-gift: a gift credit code applied at checkout (credit can't be spent on new gift credits)
    let credit = 0, creditCode = '';
    if (body.giftCode) {
      const g = await findGift(context.env, body.giftCode);
      if (!g || g.balance <= 0) {
        return new Response(JSON.stringify({error: 'That gift credit code could not be used. Please remove it and try again.'}), {status: 400, headers: cors()});
      }
      const giftsTotal = chk.giftCents;
      const eligible = Math.max(0, amount - giftsTotal);
      credit = Math.min(Math.round(g.balance * 100), eligible);
      creditCode = g.code;
      if (credit > 0 && amount - credit < 50) {
        // the credit covers the whole order: no card payment needed
        return new Response(JSON.stringify({covered: true, credit: credit / 100, amountDue: 0, code: creditCode}), {status: 200, headers: cors()});
      }
      amount -= credit;
    }

    const res = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + STRIPE_KEY,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        'amount': String(amount),
        'currency': 'usd',
        'automatic_payment_methods[enabled]': 'true',
        'metadata[productId]': body.productId || '',
        'metadata[productName]': body.productName || '',
        ...giftMetadata(body),
        ...(credit > 0 ? {'metadata[redeem_code]': creditCode, 'metadata[redeem_amount]': String(credit / 100)} : {})
      })
    });

    const intent = await res.json();

    if (intent.error) {
      return new Response(JSON.stringify({error: intent.error.message}), {status: 400, headers: cors()});
    }

    if (!intent.client_secret) {
      return new Response(JSON.stringify({error: 'Stripe returned no client_secret', details: JSON.stringify(intent)}), {status: 500, headers: cors()});
    }

    return new Response(JSON.stringify({
      clientSecret: intent.client_secret,
      publishableKey: PUB_KEY,
      credit: credit / 100,
      amountDue: amount / 100,
      code: creditCode
    }), {status: 200, headers: cors()});

  } catch(err) {
    return new Response(JSON.stringify({error: err.message}), {status: 500, headers: cors()});
  }
}

export async function onRequestOptions() {
  return new Response('', {status: 200, headers: cors()});
}

function cors() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };
}

// cg-gift: gift credit details travel with the payment (Stripe metadata values hold up to 500 characters)
function giftMetadata(body) {
  const out = {};
  const gifts = Array.isArray(body.gifts) ? body.gifts.slice(0, 10) : [];
  const clean = (v, n) => String(v || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  let n = 0;
  for (const g of gifts) {
    const a = Math.round(parseFloat(g.amount) * 100) / 100;
    if (!(a >= 25 && a <= 50000)) continue;
    const d = ['me', 'them', 'card'].includes(g.delivery) ? g.delivery : 'me';
    const e = clean(g.email, 120);
    const item = { a, t: clean(g.to, 60), f: clean(g.from, 60), m: clean(g.message, 250), d: d === 'them' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? 'me' : d, e };
    n++;
    out['metadata[gift_' + n + ']'] = JSON.stringify(item).slice(0, 500);
  }
  if (n) {
    out['metadata[gift_count]'] = String(n);
    if (body.giftOnly) out['metadata[gift_only]'] = '1';
  }
  return out;
}
