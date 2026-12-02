// Gift credit balances live on the Stripe payment that bought the credit:
//   metadata gift_code_N    the code, NCS-XXXX-XXXX
//   metadata gift_balance_N what is left (missing = never used, so the full amount)
//   metadata gift_log       short history of redemptions
const API = 'https://api.stripe.com/v1/';

export function normCode(code) {
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = c.startsWith('NCS') ? c.slice(3) : c;
  return body.length === 8 ? 'NCS-' + body.slice(0, 4) + '-' + body.slice(4) : '';
}

export async function stripeApi(env, path, form) {
  const r = await fetch(API + path, {
    method: form ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form ? new URLSearchParams(form) : undefined,
  });
  return r.json();
}

function balanceOf(meta, idx) {
  if (meta['gift_balance_' + idx] !== undefined) return Math.max(0, parseFloat(meta['gift_balance_' + idx]) || 0);
  try { return Math.max(0, parseFloat(JSON.parse(meta['gift_' + idx] || '{}').a) || 0); } catch (e) { return 0; }
}

// Find a code: returns { id, idx, balance, meta } or null
export async function findGift(env, code) {
  code = normCode(code);
  if (!code || !env.STRIPE_SECRET_KEY) return null;
  const q = Array.from({ length: 10 }, (_, i) => `metadata['gift_code_${i + 1}']:'${code}'`).join(' OR ');
  const res = await stripeApi(env, 'payment_intents/search?limit=5&query=' + encodeURIComponent(q));
  for (const pi of (res && res.data) || []) {
    if (pi.status !== 'succeeded') continue;
    const fresh = await stripeApi(env, 'payment_intents/' + pi.id + '?expand[]=latest_charge');   // search results can lag; read the live record
    const meta = (fresh && fresh.metadata) || {};
    const ch = fresh && fresh.latest_charge;
    if (meta.gift_refunded === '1' || (ch && typeof ch === 'object' && ch.amount_refunded > 0)) continue;   // refunded credits can't be used
    for (let i = 1; i <= 10; i++) {
      if (meta['gift_code_' + i] === code) return { id: pi.id, idx: i, code, balance: balanceOf(meta, i), meta };
    }
  }
  return null;
}

// Take `amount` off a code. Returns the new balance, or null if the balance is too low.
export async function spendGift(env, code, amount, note) {
  const g = await findGift(env, code);
  if (!g) return null;
  const amt = Math.round(amount * 100) / 100;
  if (g.balance + 0.005 < amt) return null;
  const left = Math.round((g.balance - amt) * 100) / 100;
  const stamp = new Date().toISOString().slice(0, 10);
  const log = ((g.meta.gift_log ? g.meta.gift_log + '; ' : '') + `${stamp} ${g.code} -$${amt} (${note || ''}) left $${left}`).slice(-500);
  await stripeApi(env, 'payment_intents/' + g.id, { ['metadata[gift_balance_' + g.idx + ']']: String(left), 'metadata[gift_log]': log });
  return { left, src: g.id };
}
