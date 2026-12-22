// POST /api/email/welcome — Send welcome email on signup
const { send, fmtMoney, _esc, validatePost, requireEmailAuth } = require('../_lib/sendgrid');

const TIER_COLORS = {
  bronze:   '#cd7f32',
  silver:   '#c0c0c0',
  gold:     '#0052FF',
  platinum: '#e5e4e2',
  diamond:  '#b9f2ff',
};

module.exports = async function handler(req, res) {
  if (!requireEmailAuth(req, res)) return;
  const body = validatePost(req, res, ['email', 'fullName', 'tier']);
  if (!body) return;

  const { email, fullName, tier, depositAmount } = body;
  const tierName  = (tier || 'bronze').charAt(0).toUpperCase() + (tier || 'bronze').slice(1);
  const tierColor = TIER_COLORS[tier] || '#0052FF';
  const deposit   = depositAmount ? fmtMoney(depositAmount) : null;

  const html = `
    <h1 style="margin:0 0 8px;font-size:28px;font-weight:600;color:#0A0B0D;">Welcome to ZEN ASSETS</h1>
    <p style="margin:0 0 24px;font-size:14px;color:#5B616E;">Your sovereign corridor deployment account is now active.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
    <tr>
      <td style="padding:20px;background:#E7F0FF;border-radius:18px;border:1px solid #C5D7FF;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="padding-bottom:12px;">
            <span style="font-size:11px;color:#5B616E;letter-spacing:0.04em;">Account Holder</span><br/>
            <span style="font-size:16px;font-weight:700;color:#0A0B0D;">${_esc(fullName)}</span>
          </td>
        </tr>
        <tr>
          <td style="padding-bottom:12px;">
            <span style="font-size:11px;color:#5B616E;letter-spacing:0.04em;">Node Tier</span><br/>
            <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${tierColor};margin-right:6px;vertical-align:middle;"></span>
            <span style="font-size:16px;font-weight:700;color:${tierColor};">${_esc(tierName)}</span>
          </td>
        </tr>
        ${deposit ? `<tr>
          <td>
            <span style="font-size:11px;color:#5B616E;letter-spacing:0.04em;">Initial Deployment</span><br/>
            <span style="font-size:16px;font-weight:700;color:#0A0B0D;">${deposit}</span>
          </td>
        </tr>` : ''}
        </table>
      </td>
    </tr>
    </table>

    <h2 style="margin:0 0 12px;font-size:16px;font-weight:700;color:#0052FF;">What Happens Next</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:8px 0;font-size:14px;color:#3D4A63;line-height:1.6;">
          <span style="color:#0052FF;font-weight:700;">1.</span>&nbsp; Your account is being verified by our compliance team.<br/>
          <span style="color:#0052FF;font-weight:700;">2.</span>&nbsp; Once cleared, your capital will be deployed across sovereign corridors.<br/>
          <span style="color:#0052FF;font-weight:700;">3.</span>&nbsp; You'll receive real-time portfolio updates and performance reports.
        </td>
      </tr>
    </table>

    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px;">
    <tr>
      <td style="background:#0052FF;border-radius:100px;padding:14px 32px;">
        <a href="https://zenassets.tech" style="color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">Access Your Dashboard →</a>
      </td>
    </tr>
    </table>

    <p style="margin:24px 0 0;font-size:12px;color:#5a6373;line-height:1.5;">
      If you did not create this account, please disregard this email or contact support at support@zenassets.tech.
    </p>
  `;

  try {
    await send(email, 'Welcome to ZEN ASSETS — Your Account is Active', html);
    res.status(200).json({ ok: true, message: 'Welcome email sent' });
  } catch (err) {
    console.error('SendGrid welcome email error:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to send email' });
  }
};
