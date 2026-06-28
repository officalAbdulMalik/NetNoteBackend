/**
 * Email service backed by Resend.
 *
 * Caregiver invites have two branches:
 *  - sendCaregiverInvite         -> invited email is NOT registered yet (full onboarding email + deep link)
 *  - sendCaregiverInviteExisting -> invited email already belongs to a user (nudge them to the in-app invite)
 *
 * All senders fail soft: a Resend/network error is logged but never thrown, so the
 * surrounding invite/notification flow still succeeds.
 */
const { Resend } = require('resend');
const env = require('../config/env');

const APP_NAME = env.appName;
const BRAND_COLOR = '#8BCF9B';

let resendClient = null;

const getResend = () => {
    if (!env.resendApiKey) {
        return null;
    }
    if (!resendClient) {
        resendClient = new Resend(env.resendApiKey);
    }
    return resendClient;
};

const ROLE_COPY = {
    admin: 'Admin — can manage caregivers and baby data',
    contributor: 'Contributor — can add logs and notes',
    viewer: 'Viewer — read only'
};

const roleLabel = (role) => ROLE_COPY[role] || role;

// Shared responsive email shell so both templates look consistent.
const layout = ({ heading, bodyHtml }) => `
  <div style="font-family: Arial, Helvetica, sans-serif; background-color: #f4f6f5; padding: 24px; color: #2d3748;">
    <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 18px rgba(0,0,0,0.06);">
      <div style="background: ${BRAND_COLOR}; padding: 24px; text-align: center;">
        <p style="margin: 0; font-size: 22px; font-weight: 800; color: #1f3d2b;">${APP_NAME}</p>
      </div>
      <div style="padding: 28px 28px 8px;">
        <h1 style="margin: 0 0 16px; font-size: 20px; color: #1a202c;">${heading}</h1>
        ${bodyHtml}
      </div>
      <div style="padding: 20px 28px 28px;">
        <p style="margin: 0; font-size: 12px; color: #a0aec0; text-align: center;">
          You're receiving this email because someone invited you to ${APP_NAME}. If this wasn't expected, you can safely ignore it.
        </p>
      </div>
    </div>
  </div>
`;

const button = (href, text) => `
  <a href="${href}" style="display: inline-block; background: ${BRAND_COLOR}; color: #1f3d2b; text-decoration: none; font-weight: 700; padding: 14px 28px; border-radius: 10px; font-size: 15px;">
    ${text}
  </a>
`;

const send = async ({ to, subject, html }) => {
    const resend = getResend();
    if (!resend) {
        // No key configured (e.g. local dev) — keep the old console behaviour so nothing silently disappears.
        console.warn(`⚠️  RESEND_API_KEY not set — skipping real email to ${to}. Subject: ${subject}`);
        return { success: false, skipped: true };
    }

    try {
        const data = await resend.emails.send({
            from: env.emailFrom,
            to,
            subject,
            html
        });
        console.log(`📧 Email sent to ${to} (subject: ${subject})`);
        return { success: true, data };
    } catch (error) {
        console.error(`❌ Failed to send email to ${to}:`, error?.message || error);
        return { success: false, error };
    }
};

/**
 * NEW user: the invited email is not registered yet.
 * Sends the full onboarding email with the app/deep link and invitation code.
 */
const sendCaregiverInvite = async ({ to, inviterName, childName, role, token }) => {
    const deepLink = `nestnote://invite?token=${token}`;
    const appLink = env.webUrl ? `${env.webUrl.replace(/\/$/, '')}/invite/${token}` : deepLink;

    const html = layout({
        heading: `${inviterName} invited you to help care for ${childName}`,
        bodyHtml: `
          <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
            <strong>${inviterName}</strong> has invited you to join the care team for
            <strong>${childName}</strong> on ${APP_NAME}.
          </p>
          <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6;">
            Your access level: <strong>${roleLabel(role)}</strong>
          </p>
          <div style="text-align: center; margin: 8px 0 24px;">
            ${button(appLink, 'Open invite in app')}
          </div>
          <p style="margin: 0 0 8px; font-size: 14px; color: #4a5568;">How to get started:</p>
          <ol style="margin: 0 0 20px; padding-left: 20px; font-size: 14px; color: #4a5568; line-height: 1.7;">
            <li>Open the invite link above on your phone.</li>
            <li>Sign up using <strong>this email address</strong>.</li>
            <li>That's it — ${childName} will be ready in your account automatically.</li>
          </ol>
          <p style="margin: 0; font-size: 12px; color: #718096; word-break: break-all;">
            If the button doesn't work, copy this link: ${appLink}
          </p>
        `
    });

    return send({
        to,
        subject: `${inviterName} invited you to track ${childName} on ${APP_NAME}`,
        html
    });
};

/**
 * EXISTING user: the invited email already belongs to a registered user.
 * They are added to the care team directly (no accept step), so this email simply
 * tells them they now have access — no signup flow, no token link.
 */
const sendCaregiverInviteExisting = async ({ to, inviterName, childName, role }) => {
    const openAppLink = env.webUrl ? `${env.webUrl.replace(/\/$/, '')}` : 'nestnote://invites';

    const html = layout({
        heading: `You've been added to ${childName}'s care team`,
        bodyHtml: `
          <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
            <strong>${inviterName}</strong> added you to the care team for
            <strong>${childName}</strong> as <strong>${roleLabel(role)}</strong>.
          </p>
          <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6;">
            Because you already have a ${APP_NAME} account, ${childName} is ready for you
            in the app — just open ${APP_NAME} to start.
          </p>
          <div style="text-align: center; margin: 8px 0 8px;">
            ${button(openAppLink, `Open ${APP_NAME}`)}
          </div>
        `
    });

    return send({
        to,
        subject: `You've been added to ${childName}'s care team on ${APP_NAME}`,
        html
    });
};

const sendPasswordReset = async ({ to, name, token, expiresMin }) => {
    const resetLink = `nestnote://reset-password?token=${token}`;

    const html = layout({
        heading: 'Reset your password',
        bodyHtml: `
          <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
            Hi ${name || 'there'}, we received a request to reset your ${APP_NAME} password.
          </p>
          <div style="text-align: center; margin: 8px 0 20px;">
            ${button(resetLink, 'Reset password')}
          </div>
          <p style="margin: 0 0 12px; font-size: 14px; color: #4a5568;">
            This link expires in <strong>${expiresMin} minutes</strong>. If you didn't request this, you can ignore this email.
          </p>
          <p style="margin: 0; font-size: 12px; color: #718096; word-break: break-all;">
            Or use this link: ${resetLink}
          </p>
        `
    });

    return send({
        to,
        subject: `Reset your ${APP_NAME} password`,
        html
    });
};

module.exports = {
    sendCaregiverInvite,
    sendCaregiverInviteExisting,
    sendPasswordReset
};
