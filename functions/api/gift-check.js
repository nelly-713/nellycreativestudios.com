// Checkout: look up a gift credit code and return its balance
import { findGift, normCode } from '../_lib/gift-ledger.js';

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const code = normCode(body.code);
    if (!code) return json({ ok: false, error: 'Please check the code. It looks like NCS-XXXX-XXXX.' }, 400);
    const g = await findGift(context.env, code);
    if (!g) return json({ ok: false, error: 'We could not find that code. If you just received it, please try again in a minute, or email nelly@nellycreativestudios.com.' }, 404);
    if (g.balance <= 0) return json({ ok: false, error: 'This gift credit has been fully used.' }, 400);
    return json({ ok: true, code, balance: g.balance });
  } catch (e) {
    return json({ ok: false, error: 'Something went wrong. Please try again.' }, 500);
  }
}
export async function onRequestOptions() { return new Response('', { status: 200, headers: hdr() }); }
function hdr() { return { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' }; }
function json(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: hdr() }); }
