// Unsubscribe. The drip (letters-drip.js) sends to Beehiiv status "active" with drip_night
// below 8, so leaving has to change both of those. Beehiiv has no tags field on this call.
// GET shows one button and changes nothing, because mail scanners open every link in a letter.
// POST unsubscribes: the button, and the one-click button Gmail and Apple Mail show (RFC 8058).
const { token } = require('./_mail.js');

const page = (statusCode, inner) => ({
  statusCode,
  headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' },
  body: `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Seven Nights · Dream Coherence</title></head><body style="margin:0;background:#FAF7F0;min-height:100vh;display:flex;align-items:center;justify-content:center;"><div style="font-family:Georgia,serif;font-size:18px;line-height:1.6;max-width:480px;text-align:center;color:#111111;padding:40px;">${inner}</div></body></html>`,
});

const HOME = '<a href="https://dreamcoherence.com" style="color:#73532D;">dreamcoherence.com</a>';
const DESK = '<a href="mailto:desk@dreamcoherence.com" style="color:#73532D;">desk@dreamcoherence.com</a>';
const LEFT = `<p>You are off the list.</p><p style="color:#6B6157;margin-top:16px;">No more letters will come. If you ever want to begin again, you can at ${HOME}.</p>`;
const FAILED = `<p>That did not go through.</p><p style="color:#6B6157;margin-top:16px;">Please try once more, or write to ${DESK} and we will take you off the list.</p>`;
const BAD_LINK = `<p>This link is incomplete.</p><p style="color:#6B6157;margin-top:16px;">Write to ${DESK} and we will take you off the list.</p>`;
const ASK = '<p>Stop the letters?</p><form method="POST" style="margin-top:24px;"><button type="submit" style="font-family:Georgia,serif;font-size:17px;color:#111111;background:#FFFFFF;border:1px solid #B9A37F;border-radius:999px;padding:12px 28px;cursor:pointer;">Unsubscribe</button></form>';

async function leave(email) {
  const base = `https://api.beehiiv.com/v2/publications/${process.env.BEEHIIV_PUBLICATION_ID}/subscriptions`;
  const auth = { 'Authorization': `Bearer ${process.env.BEEHIIV_API_KEY}` };
  const found = await fetch(`${base}/by_email/${encodeURIComponent(email)}`, { headers: auth });
  if (found.status === 404) return true; // not on the list, so nothing more will be sent
  if (!found.ok) throw new Error(`lookup ${found.status}`);
  const id = (await found.json())?.data?.id;
  if (!id) throw new Error('lookup returned no id');
  const res = await fetch(`${base}/${id}`, {
    method: 'PUT',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ unsubscribe: true, custom_fields: [{ name: 'drip_night', value: '8' }] }),
  });
  if (!res.ok) throw new Error(`update ${res.status}`);
  return true;
}

exports.handler = async (event) => {
  const { e, t } = event.queryStringParameters || {};
  if (!e || !t || token(e) !== t) return page(400, BAD_LINK);
  if (event.httpMethod !== 'POST') return page(200, ASK);
  try {
    await leave(e.toLowerCase().trim());
  } catch (err) {
    console.log('[unsub] error:', err.message);
    return page(502, FAILED);
  }
  return page(200, LEFT);
};
