import nodemailer from 'nodemailer';
import type { AppConfig } from '../config.js';

export interface StructuredEmailSection {
  heading: string;
  body: string;
}

/**
 * Sends cleanly formatted, sectioned HTML + plain-text alerts via free Gmail SMTP (App Password).
 */
export async function sendStructuredEmailAlert(params: {
  config: AppConfig;
  to?: string;
  subject: string;
  summaryLine: string;
  sections: StructuredEmailSection[];
}): Promise<{ sent: boolean; messageId?: string; error?: string }> {
  const recipient = params.to || params.config.alertEmailTo;
  if (!params.config.smtpUser || !params.config.smtpPass || !recipient) {
    return {
      sent: false,
      error: 'Missing SMTP_USER, SMTP_PASS (16-digit Gmail App Password), or recipient email.'
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: params.config.smtpHost,
      port: params.config.smtpPort,
      secure: params.config.smtpPort === 465,
      auth: {
        user: params.config.smtpUser,
        pass: params.config.smtpPass
      }
    });

    const textBody = [
      params.summaryLine,
      '',
      ...params.sections.flatMap((s) => [`=== ${s.heading} ===`, s.body, ''])
    ].join('\n');

    const htmlSections = params.sections
      .map(
        (s) => `
        <div style="margin:14px 0;padding:12px 16px;border:1px solid #e2e8f0;border-radius:8px;background:#ffffff;">
          <div style="font-weight:700;color:#0f172a;margin-bottom:6px;font-size:14px;">${escapeHtml(s.heading)}</div>
          <pre style="margin:0;white-space:pre-wrap;font-family:Segoe UI,Arial,sans-serif;font-size:13px;color:#334155;">${escapeHtml(s.body)}</pre>
        </div>`
      )
      .join('');

    const htmlBody = `
      <div style="font-family:Segoe UI,Arial,sans-serif;background:#f8fafc;padding:20px;color:#0f172a;">
        <div style="max-width:680px;margin:0 auto;">
          <div style="background:#1dbf73;color:#ffffff;padding:14px 18px;border-radius:8px 8px 0 0;font-weight:700;font-size:16px;">
            Fiverr Pro Studio — ${escapeHtml(params.subject)}
          </div>
          <div style="padding:16px;background:#f1f5f9;border-radius:0 0 8px 8px;">
            <p style="margin-top:0;font-size:14px;color:#1e293b;">${escapeHtml(params.summaryLine)}</p>
            ${htmlSections}
          </div>
        </div>
      </div>`;

    const info = await transporter.sendMail({
      from: `"Fiverr Pro Studio" <${params.config.smtpUser}>`,
      to: recipient,
      subject: `[Fiverr Pro Studio] ${params.subject}`,
      text: textBody,
      html: htmlBody
    });

    return { sent: true, messageId: info.messageId };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : String(err)
    };
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
