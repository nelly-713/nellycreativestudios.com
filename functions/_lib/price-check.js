// cg-pricecheck: the server works out what an order costs from the site's own prices,
// so a changed price in the browser can never lower what is charged.
import { PRICES, ADDONS } from './catalog.js';

const cents = (v) => Math.round(parseFloat(v) * 100);

export function checkOrder(body) {
  const refresh = 'Prices on this page are out of date. Please refresh the page and try again.';
  const items = Array.isArray(body && body.items) ? body.items.slice(0, 50) : null;
  if (!items || !items.length) return { error: refresh };
  let total = 0, giftCents = 0;
  const giftAmounts = [];
  for (const it of items) {
    const qty = Math.floor(Number(it && it.qty));
    const price = cents(it && it.price);
    if (!(qty >= 1 && qty <= 10) || !(price > 0)) return { error: refresh };
    if (it.gift) {
      if (!(price >= 2500 && price <= 5000000) || qty !== 1) return { error: 'Gift credits can be from $25 to $50,000.' };
      total += price; giftCents += price; giftAmounts.push(price);
      continue;
    }
    const id = String(it.id || '');
    const base = id.split('|')[0];
    const allowed = PRICES[base];
    if (!allowed) return { error: 'One of these pieces is no longer available online. Please refresh the page, or contact us to order it.' };
    let add = 0;
    for (const [match, extra] of (ADDONS[base] || [])) if (id.toLowerCase().includes(match)) add += extra;
    const ok = allowed.some((p) => cents(p + add) === price);
    if (!ok) return { error: refresh };
    total += price * qty;
  }
  if (Math.abs(total - cents(body.price)) > 1) return { error: refresh };
  // gift credit details must match the gift credits being paid for
  const sent = (Array.isArray(body.gifts) ? body.gifts : []).map((g) => cents(g && g.amount)).sort((a, b) => a - b);
  giftAmounts.sort((a, b) => a - b);
  if (sent.length !== giftAmounts.length || sent.some((v, i) => v !== giftAmounts[i])) return { error: refresh };
  return { cents: total, giftCents };
}
