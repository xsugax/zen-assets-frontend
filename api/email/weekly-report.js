// POST /api/email/weekly-report — Send weekly portfolio summary
// Called from admin panel (loops through users) or via Vercel cron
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
  const body = validatePost(req, res, ['email', 'fullName', 'balance']);
  if (!body) return;

  const { email, fullName, balance, earnings, tier, weeklyChange, topCorridor } = body;
  const tierName  = (tier || 'bronze').charAt(0).toUpperCase() + (tier || 'bronze').slice(1);
  const tierColor = TIER_COLORS[tier] || '#0052FF';
  const change    = parseFloat(weeklyChange) || 0;
  const changeStr = change >= 0 ? `+${fmtMoney(change)}` : `-${fmtMoney(Math.abs(change))}`;
  const changeColor = change >= 0 ? '#0052FF' : '#0A0B0D';
  const changePct = balance > 0 ? ((change / balance) * 100).toFixed(2) : '0.00';

  const html = `
    <h1 style="margin:0 0 4px;font-size:24px;font-weight:600;color:#0A0B0D;">Weekly Portfolio Report</h1>
    <p style="margin:0 0 24px;font-size:14px;color:#5B616E;">Performance summary for the week ending ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}.</p>

    <!-- Portfolio value highlight -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
    <tr>
        <td style="padding:28px 24px;background:#E7F0FF;border-radius:18px;border:1px solid #C5D7FF;text-align:center;">
        <div style="font-size:12px;color:#5B616E;margin-bottom:8px;">Total Portfolio Value</div>
        <div style="font-size:40px;font-weight:700;color:#0A0B0D;margin-bottom:4px;">${_esc(fmtMoney(balance))}</div>
        <div style="font-size:16px;font-weight:700;color:${changeColor};">${change >= 0 ? 'Up' : 'Down'} ${_esc(changeStr)} (${_esc(changePct)}%) this week</div>
      </td>
    </tr>
    </table>

    <!-- Stats row -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="8" style="margin-bottom:24px;">
    <tr>
      <td width="33%" style="padding:14px 12px;background:#E7F0FF;border-radius:16px;border:1px solid #C5D7FF;text-align:center;vertical-align:top;">
        <div style="font-size:10px;color:#5B616E;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Node Tier</div>
        <div style="font-size:16px;font-weight:800;color:${tierColor};">${_esc(tierName)}</div>
      </td>
      <td width="33%" style="padding:14px 12px;background:#E7F0FF;border-radius:16px;border:1px solid #C5D7FF;text-align:center;vertical-align:top;">
        <div style="font-size:10px;color:#5B616E;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Total Earnings</div>
        <div style="font-size:16px;font-weight:800;color:#0A0B0D;">${_esc(fmtMoney(earnings || 0))}</div>
      </td>
      <td width="33%" style="padding:14px 12px;background:#E7F0FF;border-radius:16px;border:1px solid #C5D7FF;text-align:center;vertical-align:top;">
        <div style="font-size:10px;color:#5B616E;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Top Corridor</div>
        <div style="font-size:14px;font-weight:800;color:#0A0B0D;">${_esc(topCorridor || 'NY-CORR')}</div>
      </td>
    </tr>
    </table>

    <!-- Performance summary -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
    <tr>
      <td style="padding:16px 20px;background:#E7F0FF;border-radius:18px;border:1px solid #C5D7FF;">
        <div style="font-size:13px;font-weight:700;color:#0052FF;margin-bottom:12px;">Corridor Activity</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#5B616E;">NY-CORR (New York)</td>
            <td style="padding:6px 0;font-size:13px;color:#0A0B0D;font-weight:600;text-align:right;">Active</td>
          </tr>
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#5B616E;">LDN-CORR (London)</td>
            <td style="padding:6px 0;font-size:13px;color:#0A0B0D;font-weight:600;text-align:right;">Active</td>
          </tr>
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#5B616E;">EDN-CORR (Edinburgh)</td>
            <td style="padding:6px 0;font-size:13px;color:#0A0B0D;font-weight:600;text-align:right;">Active</td>
          </tr>
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#5B616E;">HK-CORR (Hong Kong)</td>
            <td style="padding:6px 0;font-size:13px;color:#0A0B0D;font-weight:600;text-align:right;">Active</td>
          </tr>
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#5B616E;">SH-CORR (Shanghai)</td>
            <td style="padding:6px 0;font-size:13px;color:#0052FF;font-weight:600;text-align:right;">Optimising</td>
          </tr>
        </table>
      </td>
    </tr>
    </table>

    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:24px;">
    <tr>
      <td style="background:#0052FF;border-radius:100px;padding:14px 32px;">
        <a href="https://zenassets.tech" style="color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">Full Report →</a>
      </td>
    </tr>
    </table>

    <p style="margin:24px 0 0;font-size:12px;color:#5a6373;line-height:1.5;">
      Reports are generated every Monday. Corridor performance data is refreshed in real-time on your dashboard.
    </p>
  `;

  try {
    await send(email, `Weekly Report — Portfolio ${changeStr}`, html);
    res.status(200).json({ ok: true, message: 'Weekly report sent' });
  } catch (err) {
    console.error('SendGrid weekly report error:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to send email' });
  }
};
