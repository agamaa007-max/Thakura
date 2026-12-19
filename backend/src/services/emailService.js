import nodemailer from 'nodemailer';
import { env, isEmailConfigured } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (!isEmailConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: { user: env.smtpUser, pass: env.smtpPass },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  const client = getTransporter();
  if (!client) {
    return {
      sent: false,
      reason: 'EMAIL_NOT_CONFIGURED',
      message: 'SMTP email provider is not configured in backend/.env.',
    };
  }

  const info = await client.sendMail({
    from: env.emailFrom,
    to,
    subject,
    text,
    html,
  });

  return { sent: true, messageId: info.messageId };
}
