import { checkSpam, quietSuccess } from '../_lib/spam-guard.js';

export async function onRequestPost(context) {
  const RESEND_API_KEY = context.env.RESEND_API_KEY;
  const FROM_EMAIL = context.env.FROM_EMAIL || 'nelly@nellycreativestudios.com';
  if (!RESEND_API_KEY) return new Response('Missing RESEND_API_KEY', {status:500});

  try {
    const payload = await context.request.json();
    const data = payload.payload || payload;
    const firstName = data['first-name'] || '';
    const lastName = data['last-name'] || '';
    const email = data['email'] || '';
    const enquiry = data['enquiry-type'] || '';
    const message = data['message'] || '';
    const fullName = [firstName, lastName].filter(Boolean).join(' ') || 'there';
    // cg-lines: escape the customer's text and keep their line breaks in the HTML email
    const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const messageHtml = esc(message).replace(/\r?\n/g, '<br>');

    if (!email) return new Response('Missing email', {status:400});

    // cg-guard: spam protection
    const spam = checkSpam(data, context.request, ['first-name', 'last-name', 'message', 'enquiry-type']);
    if (spam.verdict === 'drop') return quietSuccess();
    const flagged = spam.verdict === 'flag';

    const htmlBody = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#F5F5F0;font-family:Georgia,serif"><table width="100%" cellpadding="0" cellspacing="0" style="background:#F5F5F0;padding:40px 20px"><tr><td align="center"><table width="560" cellpadding="0" cellspacing="0" style="background:#FFFFFF;max-width:560px;width:100%"><tr><td style="background:#0A0A0A;padding:32px 40px;text-align:center"><p style="font-family:Georgia,serif;font-size:13px;letter-spacing:0.3em;text-transform:uppercase;color:#B8962E;margin:0">Nelly Creative Studios</p></td></tr><tr><td style="padding:48px 40px 32px"><p style="font-size:13px;letter-spacing:0.2em;text-transform:uppercase;color:#B8962E;margin:0 0 16px;font-family:Arial,sans-serif">Message Received</p><p style="font-size:22px;color:#0A0A0A;margin:0 0 24px">Hi ${esc(fullName)},</p><p style="font-size:15px;line-height:1.9;color:#555;margin:0 0 24px;font-family:Arial,sans-serif">Thank you for reaching out to Nelly Creative Studios. We've received your message and will be in touch with you shortly — typically within 1–2 business days.</p><table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E8E8E8;margin-bottom:32px"><tr><td style="padding:24px"><p style="font-size:12px;letter-spacing:0.15em;text-transform:uppercase;color:#999;margin:0 0 16px;font-family:Arial,sans-serif">Your Message</p>${enquiry ? '<p style="font-size:13px;color:#B8962E;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 8px;font-family:Arial,sans-serif">' + esc(enquiry) + '</p>' : ''}<p style="font-size:14px;line-height:1.8;color:#333;margin:0;font-family:Arial,sans-serif">${messageHtml}</p></td></tr></table><p style="font-size:13px;line-height:1.8;color:#999;margin:0;font-family:Arial,sans-serif">In the meantime, explore our collection at <a href="https://nellycreativestudios.com/pages/boutique.html" style="color:#B8962E">nellycreativestudios.com</a></p></td></tr><tr><td style="background:#F5F5F0;padding:24px 40px;text-align:center;border-top:1px solid #E8E8E8"><p style="font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#999;margin:0;font-family:Arial,sans-serif">Nelly Creative Studios · Fine Jewelry · New York City</p></td></tr></table></td></tr></table></body></html>`;

    // Confirmation email to the customer (not for messages that look like spam)
    const customerRes = flagged ? { status: 200 } : await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {'Authorization': 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json'},
      body: JSON.stringify({
        from: `Nelly Creative Studios <${FROM_EMAIL}>`,
        to: [email],
        reply_to: FROM_EMAIL,
        subject: 'We received your message — Nelly Creative Studios',
        text: `Hi ${fullName},\n\nThank you for reaching out. We'll be in touch within 1–2 business days.\n\nNelly Creative Studios`,
        html: htmlBody
      })
    });

    // Notify Nelly separately with the actual message so it doesn't get lost in a shared template
    const notifyRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {'Authorization': 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json'},
      body: JSON.stringify({
        from: `Nelly Creative Studios Website <${FROM_EMAIL}>`,
        to: [FROM_EMAIL],
        reply_to: email,
        subject: (flagged ? '[Likely spam] ' : '') + 'New contact form message from ' + fullName,
        text: (flagged ? `This message was marked as likely spam (${spam.reason}). No auto-reply was sent.\n\n` : '') + `New message from the contact form:\n\nName: ${fullName}\nEmail: ${email}\nEnquiry type: ${enquiry || 'n/a'}\n\nMessage:\n${message}`
      })
    });

    if (customerRes.status >= 400 || notifyRes.status >= 400) {
      const err = await (customerRes.status >= 400 ? customerRes : notifyRes).text();
      return new Response('Email failed: ' + err, {status:500});
    }
    return new Response(JSON.stringify({success:true}), {status:200, headers:{'Content-Type':'application/json'}});
  } catch(err) {
    return new Response(err.message, {status:500});
  }
}