// Drip: runs at 33 minutes past every hour (UTC); sends only in the 3 PM hour
// US Eastern, so every letter arrives at 3:33 PM ET, daylight saving included.
// Reads drip_night and drip_start from Beehiiv custom fields.
// Letter n is due on the nth Eastern calendar day after signup:
// Night One the day after signup, whatever the signup hour.
// One letter per subscriber per run, and one qualifying run per day,
// so nobody gets two letters in a day and none is skipped.
const { sendNight } = require('./_mail.js');
const BATCH_CAP = 40;
const SEND_TZ = 'America/New_York';
const SEND_HOUR = 15;

function zonedParts(ms, tz) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hour12: false,
  }).formatToParts(new Date(ms));
  const get = (t) => parseInt(parts.find(p => p.type === t).value, 10);
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour') % 24 };
}

// Days since 1970-01-01 of the calendar date in tz.
function dayNumber(ms, tz = SEND_TZ) {
  const { y, m, d } = zonedParts(ms, tz);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

function isSendHour(nowMs = Date.now()) {
  return zonedParts(nowMs, SEND_TZ).h === SEND_HOUR;
}

function isDue(startTime, next, nowMs = Date.now()) {
  return dayNumber(nowMs) - dayNumber(startTime) >= next;
}

exports.handler = async () => {
  if (!isSendHour()) { console.log('[drip] outside the 3 PM Eastern hour'); return { statusCode: 200, body: '{}' }; }
  const pubId = process.env.BEEHIIV_PUBLICATION_ID;
  const apiKey = process.env.BEEHIIV_API_KEY;
  if (!pubId || !apiKey) { console.log('[drip] missing credentials'); return { statusCode: 200, body: '{}' }; }

  let sentCount = 0;
  let scanned = 0;
  let cursor = null;

  try {
    for (let iter = 0; iter < 10 && sentCount < BATCH_CAP; iter++) {
      const url = new URL(`https://api.beehiiv.com/v2/publications/${pubId}/subscriptions`);
      url.searchParams.set('status', 'active');
      url.searchParams.set('limit', '100');
      url.searchParams.set('expand', 'custom_fields');
      if (cursor) url.searchParams.set('cursor', cursor);

      const res = await fetch(url.toString(), { headers: { 'Authorization': `Bearer ${apiKey}` } });
      const data = await res.json();
      const subs = data?.data || [];
      console.log(`[drip] page ${iter+1}: ${subs.length} subs`);
      if (subs.length === 0) break;
      scanned += subs.length;

      for (const sub of subs) {
        if (sentCount >= BATCH_CAP) break;
        const fields = sub.custom_fields || [];
        const nightField = fields.find(f => f.name === 'drip_night');
        const startField = fields.find(f => f.name === 'drip_start');
        if (!nightField || !startField) continue;

        const lastSent = parseInt(String(nightField.value ?? ''), 10);
        const startTime = parseInt(String(startField.value ?? ''), 10);
        if (isNaN(lastSent) || isNaN(startTime) || lastSent >= 8) continue;

        const next = lastSent + 1;
        if (!isDue(startTime, next)) continue;

        console.log(`[drip] sending email ${next} to ${sub.email}`);
        const sent = await sendNight(sub.email, next);
        if (sent.ok) {
          const patchRes = await fetch(`https://api.beehiiv.com/v2/publications/${pubId}/subscriptions/${sub.id}`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ custom_fields: [{ name: 'drip_night', value: String(next) }] }),
          });
          console.log(`[drip] patch status: ${patchRes.status}`);
          sentCount++;
        } else {
          console.log(`[drip] send failed:`, sent.error);
        }
      }

      cursor = data?.pagination?.next_cursor || null;
      if (!cursor) break;
    }
  } catch (e) {
    console.log('[drip] error:', e.message);
  }

  console.log(`[drip] scanned ${scanned}, sent ${sentCount}`);
  return { statusCode: 200, body: JSON.stringify({ scanned, sent: sentCount }) };
};

exports._test = { dayNumber, isSendHour, isDue };
