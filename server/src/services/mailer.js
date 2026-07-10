const axios = require('axios');
const env = require('../config/env');

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

/**
 * Sends a transactional email via Brevo's REST API.
 * @param {Object} opts
 * @param {string} opts.to - recipient email
 * @param {string} opts.toName - recipient display name
 * @param {string} opts.subject
 * @param {string} opts.html
 */
async function sendEmail({ to, toName, subject, html }) {
  await axios.post(
    BREVO_ENDPOINT,
    {
      sender: { email: env.brevoSenderEmail, name: env.brevoSenderName },
      to: [{ email: to, name: toName || to }],
      subject,
      htmlContent: html
    },
    {
      headers: {
        'api-key': env.brevoApiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      timeout: 15000
    }
  );
}

function applicationSubmittedTemplate({ applicantName, applicationNo, trackingUrl }) {
  return `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;">
      <h2 style="color:#0c4206;">Application Received</h2>
      <p>Magandang araw, ${applicantName}!</p>
      <p>Thank you for applying for membership with <strong>PAMET Cavite Chapter</strong>. Your application has been received and is now being processed.</p>
      <p style="font-size:15px;">
        <strong>Application No.:</strong> ${applicationNo}<br>
      </p>
      <p>You can track the progress of your application at any time using the link below:</p>
      <p><a href="${trackingUrl}" style="background:#0c4206;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;display:inline-block;">Track My Application</a></p>
      <p style="font-size:12px;color:#6b7280;">If the button doesn't work, copy and paste this link into your browser:<br>${trackingUrl}</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
      <p style="font-size:12px;color:#9ca3af;">PAMET Cavite Chapter · Philippine Association of Medical Technologists, Inc.</p>
    </div>
  `;
}

function accountCreatedTemplate({ applicantName, memberId, email, tempPassword, coverageMonths, validUntil, loginUrl }) {
  return `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;">
      <h2 style="color:#0c4206;">Welcome to PAMET Cavite Chapter!</h2>
      <p>Magandang araw, ${applicantName}!</p>
      <p>Your membership application has been fully verified and your member account is now active.</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0;">
        <tr><td style="padding:6px 0;color:#6b7280;">Member ID</td><td style="padding:6px 0;font-weight:700;">${memberId}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;">Login Email</td><td style="padding:6px 0;font-weight:700;">${email}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;">Temporary Password</td><td style="padding:6px 0;font-weight:700;">${tempPassword}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;">Coverage</td><td style="padding:6px 0;font-weight:700;">${coverageMonths} month(s)</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;">Valid Until</td><td style="padding:6px 0;font-weight:700;">${validUntil}</td></tr>
      </table>
      <p><a href="${loginUrl}" style="background:#0c4206;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;display:inline-block;">Log In to My Account</a></p>
      <p style="font-size:12px;color:#dc2626;">For your security, please log in and change your password as soon as possible.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
      <p style="font-size:12px;color:#9ca3af;">PAMET Cavite Chapter · Philippine Association of Medical Technologists, Inc.</p>
    </div>
  `;
}

function rejectionTemplate({ applicantName, applicationNo, stage, reason, trackingUrl }) {
  return `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;">
      <h2 style="color:#dc2626;">Action Needed on Your Application</h2>
      <p>Magandang araw, ${applicantName}!</p>
      <p>Your application (<strong>${applicationNo}</strong>) needs attention at the <strong>${stage}</strong> stage.</p>
      <p style="background:#fef2f2;border-left:4px solid #dc2626;padding:12px 14px;border-radius:6px;">${reason}</p>
      <p>Please review and resubmit the required information using the link below:</p>
      <p><a href="${trackingUrl}" style="background:#dc2626;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;display:inline-block;">View My Application</a></p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
      <p style="font-size:12px;color:#9ca3af;">PAMET Cavite Chapter · Philippine Association of Medical Technologists, Inc.</p>
    </div>
  `;
}

function passwordResetTemplate({ fullName, code }) {
  return `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;">
      <h2 style="color:#0c4206;">Password Reset Code</h2>
      <p>Magandang araw, ${fullName}!</p>
      <p>We received a request to reset your PAMET Cavite Chapter account password. Use the verification code below to continue:</p>
      <p style="text-align:center;margin:28px 0;">
        <span style="display:inline-block;background:#ecfdf5;color:#0c4206;font-size:32px;font-weight:800;letter-spacing:8px;padding:14px 24px;border-radius:10px;">${code}</span>
      </p>
      <p style="font-size:13px;color:#6b7280;">This code expires in 10 minutes. If you didn't request a password reset, you can safely ignore this email.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
      <p style="font-size:12px;color:#9ca3af;">PAMET Cavite Chapter · Philippine Association of Medical Technologists, Inc.</p>
    </div>
  `;
}

module.exports = {
  sendEmail,
  applicationSubmittedTemplate,
  accountCreatedTemplate,
  rejectionTemplate,
  passwordResetTemplate
};
