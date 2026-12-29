// Subscribe: put the address on the Beehiiv list, set the drip fields, send the orientation.
// Answers ok only when the letters will really come, so the page never promises one that will not.
const { sendNight } = require('./_mail.js');

const reply = (statusCode, body) => ({ statusCode, body: JSON.stringify(body) });

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  let email, tz;
  try { ({ email, tz } = JSON.parse(event.body || '{}')); } catch { return reply(400, { error: 'Bad request' }); }
  const valid = typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  if (!valid) return reply(400, { error: 'Invalid email' });
  email = email.trim().toLowerCase();
  tz = (typeof tz === 'string' && tz.length > 1) ? tz : 'America/New_York';

  const base = `https://api.beehiiv.com/v2/publications/${process.env.BEEHIIV_PUBLICATION_ID}/subscriptions`;
  const headers = { 'Authorization': `Bearer ${process.env.BEEHIIV_API_KEY}`, 'Content-Type': 'application/json' };
  const dripFields = [
    { name: 'drip_night', value: '0' },
    { name: 'drip_start', value: String(Date.now()) },
    { name: 'drip_tz', value: tz },
  ];

  try {
    // Someone partway through keeps their place. Someone who finished, or who left and has
    // come back through the form, starts again from the beginning.
    const found = await fetch(`${base}/by_email/${encodeURIComponent(email)}?expand=custom_fields`, { headers });
    const existing = found.ok ? (await found.json())?.data : null;
    if (existing) {
      const field = (existing.custom_fields || []).find(f => f.name === 'drip_night');
      const night = parseInt(String(field?.value ?? ''), 10);
      if (existing.status === 'active' && night > 0 && night < 8) return reply(200, { ok: true, status: 'exists' });
    }

    let id = existing?.id;
    if (!existing || existing.status !== 'active') {
      const created = await fetch(base, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email,
          reactivate_existing: true, // the person filled in the form again themselves
          send_welcome_email: false,
          utm_source: 'dreamcoherence.com',
          utm_medium: 'website',
          custom_fields: dripFields,
        }),
      });
      if (!created.ok) throw new Error(`create ${created.status}`);
      id = (await created.json())?.data?.id || id;
    }
    if (!id) throw new Error('no subscription id');

    const patched = await fetch(`${base}/${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ custom_fields: dripFields }),
    });
    if (!patched.ok) throw new Error(`drip fields ${patched.status}`);

    const sent = await sendNight(email, 0);
    if (!sent.ok) throw new Error(`orientation: ${sent.error}`);
  } catch (e) {
    console.log('[subscribe] error:', e.message);
    return reply(502, { error: 'Signup failed' });
  }
  return reply(200, { ok: true, sent: true });
};
