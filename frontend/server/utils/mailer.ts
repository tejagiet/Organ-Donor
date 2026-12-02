import nodemailer from 'nodemailer';
import { env } from '../config/env';

interface MailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendOptionalEmail(options: MailOptions): Promise<{ sent: boolean; reason?: string }> {
  if (!env.SMTP_ENABLED || !env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD) {
    return { sent: false, reason: 'SMTP disabled or unconfigured (in-app notifications active)' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT || 587,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      },
    });

    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });

    return { sent: true };
  } catch (err) {
    console.warn('Optional SMTP delivery failed:', (err as Error).message);
    return { sent: false, reason: (err as Error).message };
  }
}
