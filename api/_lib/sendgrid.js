// ════════════════════════════════════════════════════════════
//  _lib/sendgrid.js — Shared SendGrid helpers & branded templates
//  ZEN ASSETS — Sovereign Capital Intelligence
// ════════════════════════════════════════════════════════════
const sgMail = require('@sendgrid/mail');

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || 'noreply@zenassets.tech';
const FROM_NAME  = 'ZEN ASSETS';

// ── Branded HTML wrapper ──────────────────────────────────
function wrapHtml(title, bodyContent) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${_esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:#F7F7F7;font-family:Inter,Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F7F7;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:22px;border:1px solid #C5D7FF;overflow:hidden;">

  <!-- Header -->
  <tr><td style="background:linear-gradient(165deg,#071433,#0052FF 46%,#02102C);padding:32px 40px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td>
        <div style="font-size:22px;font-weight:600;color:#FFFFFF;letter-spacing:0.04em;font-family:Inter,Arial,Helvetica,sans-serif;">ZEN ASSETS</div>
        <div style="font-size:12px;color:#D6E4FF;letter-spacing:0.04em;margin-top:4px;">Private account</div>
      </td>
      <td align="right" style="vertical-align:middle;">
        <div style="width:40px;height:40px;background:#FFFFFF;border-radius:50%;text-align:center;line-height:40px;font-size:16px;color:#0052FF;font-weight:700;">Z</div>
      </td>
    </tr>
    </table>
  </td></tr>

  <!-- Body -->
  <tr><td style="padding:36px 40px;color:#0A0B0D;">
    ${bodyContent}
  </td></tr>

  <!-- Footer -->
  <tr><td style="background:#E7F0FF;padding:24px 40px;border-top:1px solid #C5D7FF;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td>
      <p style="margin:0 0 8px;font-size:12px;color:#5B616E;line-height:1.5;">
        This notice was sent for one account only. ZEN ASSETS will never ask for your password by email.
      </p>
      <p style="margin:0;font-size:12px;color:#0052FF;">
        zenassets.tech
      </p>
    </td></tr>
    </table>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

// ── Helper: gold stat box ─────────────────────────────────
function statBox(label, value, color) {
  const c = color || '#0A0B0D';
  return `<td style="padding:12px 16px;background:#E7F0FF;border-radius:16px;border:1px solid #C5D7FF;text-align:center;">
    <div style="font-size:11px;color:#5B616E;letter-spacing:0.04em;margin-bottom:4px;">${_esc(label)}</div>
    <div style="font-size:20px;font-weight:700;color:${c === '#ffffff' || c === '#fff' ? '#0A0B0D' : c};">${_esc(value)}</div>
  </td>`;
}

// ── Helper: divider ───────────────────────────────────────
function divider() {
  return '<tr><td style="padding:16px 0;"><hr style="border:none;border-top:1px solid #C5D7FF;margin:0;"/></td></tr>';
}

// ── HTML-escape ───────────────────────────────────────────
function _esc(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Format money ──────────────────────────────────────────
function fmtMoney(n) {
  const num = parseFloat(n) || 0;
  return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ── Send email ────────────────────────────────────────────
async function send(to, subject, htmlBody) {
  const msg = {
    to,
    from: { email: FROM_EMAIL, name: FROM_NAME },
    subject,
    html: wrapHtml(subject, htmlBody),
  };
  await sgMail.send(msg);
}

// ── Require shared secret (Vercel env: EMAIL_API_SECRET, CRON_SECRET for cron) ──
function requireEmailAuth(req, res) {
  const secret = process.env.EMAIL_API_SECRET || process.env.CRON_SECRET;
  if (!secret) {
    console.error('[EMAIL API] EMAIL_API_SECRET not configured');
    res.status(503).json({ error: 'Email API not configured' });
    return false;
  }
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const headerSecret = req.headers['x-api-secret'] || bearer;
  const cronSecret = req.headers['x-vercel-cron-secret'] || req.query?.cron_secret;
  if (headerSecret === secret || cronSecret === secret) return true;
  res.status(401).json({ error: 'Unauthorized' });
  return false;
}

// ── Validate request method + parse body ──────────────────
function validatePost(req, res, requiredFields) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return null;
  }
  const body = req.body;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid request body' });
    return null;
  }
  for (const field of requiredFields) {
    if (!body[field] && body[field] !== 0) {
      res.status(400).json({ error: `Missing required field: ${field}` });
      return null;
    }
  }
  // Basic email validation
  if (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    res.status(400).json({ error: 'Invalid email address' });
    return null;
  }
  return body;
}

module.exports = { send, wrapHtml, statBox, divider, fmtMoney, _esc, validatePost, requireEmailAuth };
