// Perfect Nature: an email address opens the guide on the page and brings a copy by email.
// The address joins the one Beehiiv list. It never starts, restarts or moves the Seven Nights letters.
// POST {email} from the form, or POST {key} from the link in the copy and on return visits.
const crypto = require('crypto');
const { sendMail } = require('./_mail.js');
const { HTML, PDF } = require('../lib/perfect-nature-content.js');
const { copyLetter } = require('../lib/perfect-nature-letter.js');

const KEY = crypto.createHash('sha256').update('perfect-nature' + (process.env.UNSUB_SECRET || '')).digest('hex').slice(0, 24);
const reply = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  body: JSON.stringify(body),
});
const guide = { key: KEY, html: HTML, pdf: PDF };

async function addToList(email) {
  const base = `https://api.beehiiv.com/v2/publications/${process.env.BEEHIIV_PUBLICATION_ID}/subscriptions`;
  const headers = { 'Authorization': `Bearer ${process.env.BEEHIIV_API_KEY}`, 'Content-Type': 'application/json' };
  const found = await fetch(`${base}/by_email/${encodeURIComponent(email)}`, { headers });
  if (!found.ok && found.status !== 404) throw new Error(`lookup ${found.status}`);
  const existing = found.ok ? (await found.json())?.data : null;
  let id = existing?.id;

  if (existing && existing.status !== 'active') {
    // Someone who left is coming back for the guide only: hold the letters at finished first,
    // so that returning to the list cannot set an old run of Seven Nights going again.
    const held = await fetch(`${base}/${id}`, {
      method: 'PATCH', headers, body: JSON.stringify({ custom_fields: [{ name: 'drip_night', value: '8' }] }),
    });
    if (!held.ok) throw new Error(`hold ${held.status}`);
  }
  if (!existing || existing.status !== 'active') {
    const created = await fetch(base, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email,
        reactivate_existing: true, // the person filled in the form themselves
        send_welcome_email: false,
        utm_source: 'dreamcoherence.com',
        utm_medium: 'website',
        utm_campaign: 'perfect-nature',
      }),
    });
    if (!created.ok) throw new Error(`create ${created.status}`);
    id = (await created.json())?.data?.id || id;
  }
  if (!id) throw new Error('no subscription id');

  // The tag says who came for the guide. Useful, not essential, so a failure here stops nothing.
  try {
    const tagged = await fetch(`${base}/${id}/tags`, { method: 'POST', headers, body: JSON.stringify({ tags: ['Perfect Nature'] }) });
    if (!tagged.ok) console.log('[guide] tag', tagged.status);
  } catch (e) { console.log('[guide] tag error:', e.message); }
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  let email, key, website;
  try { ({ email, key, website } = JSON.parse(event.body || '{}')); } catch { return reply(400, { error: 'Bad request' }); }
  if (key !== undefined) return key === KEY ? reply(200, guide) : reply(403, { error: 'Unknown key' });
  if (website) return reply(400, { error: 'Bad request' }); // a field people never see; only bots fill it

  const valid = typeof email === 'string' && email.length < 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  if (!valid) return reply(400, { error: 'Invalid email' });
  email = email.trim().toLowerCase();

  try { await addToList(email); } catch (e) {
    console.log('[guide] list error:', e.message);
    return reply(502, { error: 'Signup failed' });
  }
  let sent = false;
  try {
    const r = await sendMail(email, copyLetter(`https://dreamcoherence.com/perfect-nature#k=${KEY}`, `https://dreamcoherence.com${PDF}`));
    sent = r.ok;
    if (!r.ok) console.log('[guide] mail error:', r.error);
  } catch (e) { console.log('[guide] mail error:', e.message); }
  return reply(200, { ...guide, sent });
};
