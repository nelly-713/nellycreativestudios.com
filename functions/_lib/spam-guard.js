// Spam protection for the website forms (contact, Drop a Hint, newsletter).
// Real visitors send the form from a page on this site, after a few seconds, with a token the site's script adds.
// Bots usually post straight to /api/... with none of that.
//   'drop' : certainly a bot. Send nothing, but answer "success" so the bot learns nothing.
//   'flag' : looks like a sales pitch or spam text. Nelly still gets it, marked, and no auto-reply is sent.
//   'ok'   : normal.
const ALLOWED = /^(https?:\/\/)?((www\.)?nellycreativestudios\.com|[a-z0-9-]+\.nellycreativestudios\.pages\.dev|nellycreativestudios\.pages\.dev|localhost(:\d+)?|127\.0\.0\.1(:\d+)?)(\/|$)/i;
const SPAM_WORDS = /\b(seo|backlinks?|guest post|link building|rank(ing)? (your|on)|first page of google|search engine optimi[sz]ation|web ?design (services|agency)|marketing (services|agency)|digital marketing|lead generation|increase (your )?(traffic|sales)|crypto|bitcoin|forex|casino|betting|loan|viagra|cialis|whats ?app|telegram|outsourc\w*|virtual assistant|app development|video editing services|unsubscribe|dear (sir|madam|business owner)|business proposal|partnership opportunity)\b/i;

export function checkSpam(data, request, fields) {
  data = data || {};
  if (data['bot-field'] || data.website || data.url) return { verdict: 'drop', reason: 'honeypot' };

  const origin = request.headers.get('Origin') || request.headers.get('Referer') || '';
  if (!ALLOWED.test(origin)) return { verdict: 'drop', reason: 'not sent from the website (' + (origin || 'no origin') + ')' };

  const t = Number(data._t), k = String(data._k || '');
  if (!t || k !== (t * 7 + 1301).toString(36)) return { verdict: 'drop', reason: 'no website token' };
  const age = Date.now() - t;
  if (age < 3000) return { verdict: 'drop', reason: 'sent too fast' };
  if (age > 7 * 24 * 3600 * 1000) return { verdict: 'drop', reason: 'token too old' };

  const text = (fields || []).map((f) => String(data[f] || '')).join(' \n ');
  const links = (text.match(/https?:\/\/|www\.|\.(ru|cn|xyz|top|biz|info)\b/gi) || []).length;
  const name = String(data['first-name'] || '') + ' ' + String(data['last-name'] || '') + ' ' + String(data['recipient-name'] || '');
  if (/https?:\/\/|www\.|\.com\b/i.test(name)) return { verdict: 'flag', reason: 'link in the name' };
  if (links >= 2) return { verdict: 'flag', reason: links + ' links in the message' };
  if (SPAM_WORDS.test(text)) return { verdict: 'flag', reason: 'sales or spam wording' };
  if (/[Ѐ-ӿ]{6,}/.test(text)) return { verdict: 'flag', reason: 'Cyrillic text' };
  return { verdict: 'ok', reason: '' };
}

export function quietSuccess() {
  return new Response(JSON.stringify({ success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
