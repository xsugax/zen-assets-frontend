// POST /api/email/deposit — Send deposit confirmation email
const { send, fmtMoney, _esc, statBox, validatePost, requireEmailAuth } = require('../_lib/sendgrid');

module.exports = async function handler(req, res) {
  if (!requireEmailAuth(req, res)) return;
  const body = validatePost(req, res, ['email', 'fullName', 'amount']);
  if (!body) return;

  const { email, fullName, amount, method, newBalance, reference } = body;

  const html = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:600;color:#0A0B0D;">Deposit Confirmed</h1>
    <p style="margin:0 0 24px;font-size:14px;color:#5B616E;">Your capital deployment has been processed successfully.</p>

    <!-- Amount highlight -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
    <tr>
        <td style="padding:24px;background:#E7F0FF;border-radius:18px;border:1px solid #C5D7FF;text-align:center;">
        <div style="font-size:12px;color:#5B616E;margin-bottom:6px;">Amount Deployed</div>
        <div style="font-size:36px;font-weight:700;color:#0A0B0D;">Completed: +${_esc(fmtMoney(amount))}</div>
      </td>
    </tr>
    </table>

    <!-- Details -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
    <tr>
      <td style="padding:16px 20px;background:#E7F0FF;border-radius:18px;border:1px solid #C5D7FF;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:8px 0;font-size:13px;color:#5B616E;border-bottom:1px solid rgba(255,255,255,0.04);">Account Holder</td>
            <td style="padding:8px 0;font-size:13px;color:#0A0B0D;font-weight:600;text-align:right;border-bottom:1px solid rgba(255,255,255,0.04);">${_esc(fullName)}</td>
          </tr>
          ${method ? `<tr>
            <td style="padding:8px 0;font-size:13px;color:#5B616E;border-bottom:1px solid rgba(255,255,255,0.04);">Method</td>
            <td style="padding:8px 0;font-size:13px;color:#0A0B0D;font-weight:600;text-align:right;border-bottom:1px solid rgba(255,255,255,0.04);">${_esc(method)}</td>
          </tr>` : ''}
          ${reference ? `<tr>
            <td style="padding:8px 0;font-size:13px;color:#5B616E;border-bottom:1px solid rgba(255,255,255,0.04);">Reference</td>
            <td style="padding:8px 0;font-size:13px;color:#0A0B0D;font-weight:600;text-align:right;border-bottom:1px solid rgba(255,255,255,0.04);font-family:monospace;font-size:12px;">${_esc(reference)}</td>
          </tr>` : ''}
          ${newBalance != null ? `<tr>
            <td style="padding:8px 0;font-size:13px;color:#5B616E;">New Balance</td>
            <td style="padding:8px 0;font-size:15px;color:#0A0B0D;font-weight:800;text-align:right;">${_esc(fmtMoney(newBalance))}</td>
          </tr>` : ''}
          <tr>
            <td style="padding:8px 0;font-size:13px;color:#5B616E;">Date</td>
            <td style="padding:8px 0;font-size:13px;color:#0A0B0D;font-weight:600;text-align:right;">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</td>
          </tr>
        </table>
      </td>
    </tr>
    </table>

    <p style="margin:0 0 4px;font-size:14px;color:#3D4A63;line-height:1.6;">
      Your funds are now active across our sovereign deployment corridors. Returns are compounded autonomously — monitor performance in real-time from your dashboard.
    </p>

    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:24px;">
    <tr>
      <td style="background:#0052FF;border-radius:100px;padding:14px 32px;">
        <a href="https://zenassets.tech" style="color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">View Portfolio →</a>
      </td>
    </tr>
    </table>

    <p style="margin:24px 0 0;font-size:12px;color:#5a6373;line-height:1.5;">
      If you did not authorise this deposit, contact support immediately at support@zenassets.tech.
    </p>
  `;

  try {
    await send(email, `Deposit Confirmed — ${fmtMoney(amount)} Deployed`, html);
    res.status(200).json({ ok: true, message: 'Deposit confirmation sent' });
  } catch (err) {
    console.error('SendGrid deposit email error:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to send email' });
  }
};
