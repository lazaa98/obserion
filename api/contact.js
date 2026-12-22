/* Contact form backend. Vercel runs this file at /api/contact.

   TODO before the form can send anything (until then it answers "not_configured"
   and the page tells the visitor that the message was NOT sent):
   1. Create an account at https://resend.com and verify the domain obserion.com there.
   2. In Vercel: Project > Settings > Environment Variables, add
        RESEND_API_KEY   the key from Resend
        CONTACT_FROM     sender on the verified domain, for example: Obserion <web@obserion.com>
        CONTACT_TO       optional, where inquiries go; info@obserion.com when not set
   3. Redeploy, then send one test message through the form.
   Never write the key into this file or into content.js. */

const SERVICES = {
  assessment: 'Security assessment',
  siem: 'SIEM deployment',
  monitoring: 'SIEM deployment + managed monitoring',
  network: 'Network and firewall security',
  unsure: 'Not sure yet'
};
const LIMITS = { name: 120, email: 200, company: 160, devices: 20, message: 4000 };

/* A light brake on repeated sending. It lives in the memory of one server instance, so it is
   not a full rate limit; for that, add a rule in the Vercel Firewall. */
const WINDOW = 10 * 60 * 1000, MAX_PER_WINDOW = 5;
const recent = new Map();
function tooMany(ip, now) {
  for (const [k, times] of recent) if (now - times[times.length - 1] > WINDOW) recent.delete(k);
  const times = (recent.get(ip) || []).filter(t => now - t < WINDOW);
  times.push(now);
  recent.set(ip, times);
  return times.length > MAX_PER_WINDOW;
}

/* Spam protection, besides the hidden field and the limit above: the request must come from a page of
   this site, not sooner than 3 seconds after the page was opened, and with at most 3 links. */
const MIN_SECONDS = 3, MAX_LINKS = 3;
function fromThisSite(req) {
  try {
    return new URL(req.headers.origin).host === (req.headers['x-forwarded-host'] || req.headers.host);
  } catch (e) { return false; }
}
function looksLikeSpam(body) {
  if (body.website) return true;                                            /* a field people cannot see */
  if (typeof body.seconds !== 'number' || !(body.seconds >= MIN_SECONDS)) return true;
  return typeof body.message === 'string' && (body.message.match(/https?:\/\/|www\./gi) || []).length > MAX_LINKS;
}

function check(body) {
  const data = {}, invalid = [];
  for (const key of Object.keys(LIMITS)) {
    const raw = body[key] === undefined || body[key] === null ? '' : body[key];
    if (typeof raw !== 'string') { invalid.push(key); continue; }
    /* only the message may contain line breaks */
    data[key] = key === 'message' ? raw.trim() : raw.replace(/\s+/g, ' ').trim();
    if (data[key].length > LIMITS[key]) invalid.push(key);
  }
  if (!data.name) invalid.push('name');
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]{2,}$/.test(data.email || '')) invalid.push('email');
  if (!Object.prototype.hasOwnProperty.call(SERVICES, body.service)) invalid.push('service');
  data.service = body.service;
  data.lang = body.lang === 'sr' ? 'sr' : 'en';
  return { data, invalid: [...new Set(invalid)] };
}

module.exports = async function handler(req, res) {
  const answer = (status, content) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(status).json(content);
  };

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return answer(405, { ok: false, error: 'method_not_allowed' });
  }
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return answer(415, { ok: false, error: 'json_only' });

  if (!fromThisSite(req)) return answer(403, { ok: false, error: 'other_site' });

  const key = process.env.RESEND_API_KEY, from = process.env.CONTACT_FROM;
  if (!key || !from) {
    console.error('Contact form: RESEND_API_KEY or CONTACT_FROM is not set, so the inquiry was not sent.');
    return answer(503, { ok: false, error: 'not_configured' });
  }

  let body;
  try { body = req.body; } catch (e) { body = null; }      /* Vercel throws here when the JSON is broken */
  if (!body || typeof body !== 'object' || Array.isArray(body)) return answer(400, { ok: false, error: 'invalid', fields: [] });

  if (looksLikeSpam(body)) return answer(400, { ok: false, error: 'rejected' });

  const { data, invalid } = check(body);
  if (invalid.length) return answer(400, { ok: false, error: 'invalid', fields: invalid });

  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  if (tooMany(ip, Date.now())) return answer(429, { ok: false, error: 'too_many' });

  const service = SERVICES[data.service];
  try {
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: from,
        to: [process.env.CONTACT_TO || 'info@obserion.com'],
        reply_to: data.email,
        subject: 'Website inquiry: ' + service + (data.company ? ', ' + data.company : ''),
        text: [
          'Name: ' + data.name,
          'Email: ' + data.email,
          'Company: ' + (data.company || '-'),
          'Devices: ' + (data.devices || '-'),
          'Service: ' + service,
          'Page language: ' + data.lang,
          '',
          data.message || '(no message)'
        ].join('\n')
      }),
      signal: AbortSignal.timeout(8000)
    });
    const result = await sent.json().catch(() => ({}));
    if (!sent.ok || !result.id) {
      /* the reason goes to the Vercel log, without the visitor's details */
      console.error('Contact form: Resend answered ' + sent.status + ' ' + (result.name || ''));
      return answer(502, { ok: false, error: 'send_failed' });
    }
    return answer(200, { ok: true });
  } catch (e) {
    console.error('Contact form: ' + e.name);
    return answer(502, { ok: false, error: 'send_failed' });
  }
};
