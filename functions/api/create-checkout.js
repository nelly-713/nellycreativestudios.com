// cg-pricecheck: this old checkout route is no longer used by the site, so it is switched off.
export async function onRequest() {
  return new Response(JSON.stringify({ error: 'Please use the checkout on nellycreativestudios.com.' }), { status: 410, headers: { 'Content-Type': 'application/json' } });
}
