import nodemailer from 'nodemailer';
import type { SmtpConfig } from './config.ts';
import type { EnquiryRecord } from './db.ts';

export interface EmailMessagePayload {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailTransport {
  sendMail(payload: EmailMessagePayload): Promise<void>;
}

export interface EmailSendResult {
  sent: boolean;
  errorCategory?: string;
}

export interface EmailService {
  isConfigured(): boolean;
  sendEnquiryNotification(enquiry: EnquiryRecord): Promise<EmailSendResult>;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n\0]/g, '').trim();
}

export function categorizeEmailError(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'TRANSPORT_ERROR';
  }

  const errObj = error as { code?: unknown; responseCode?: unknown };
  const code = typeof errObj.code === 'string' ? errObj.code.toUpperCase() : '';
  const responseCode = typeof errObj.responseCode === 'number' ? errObj.responseCode : 0;

  if (code === 'EAUTH' || responseCode === 535 || responseCode === 534) {
    return 'AUTH_ERROR';
  }
  if (code === 'ETIMEDOUT' || code === 'ESOCKET' || code === 'ECONNRESET') {
    return 'CONNECTION_TIMEOUT';
  }
  if (code === 'ECONNREFUSED') {
    return 'CONNECTION_REFUSED';
  }
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    return 'DNS_ERROR';
  }
  if (code === 'EENVELOPE' || (responseCode >= 500 && responseCode < 600)) {
    return 'RECIPIENT_REJECTED';
  }

  return 'TRANSPORT_ERROR';
}

export function createNodemailerTransport(smtp: SmtpConfig): EmailTransport {
  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  return {
    async sendMail(payload: EmailMessagePayload): Promise<void> {
      await transporter.sendMail({
        from: payload.from,
        to: payload.to,
        replyTo: payload.replyTo,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      });
    },
  };
}

export function buildEnquiryEmail(enquiry: EnquiryRecord, smtp: SmtpConfig): EmailMessagePayload {
  const safeSubjectType = sanitizeHeaderValue(enquiry.enquiryType);
  const safeCompany = sanitizeHeaderValue(enquiry.company);
  const safeRef = sanitizeHeaderValue(enquiry.reference);

  const subject = `[Aquagen Enquiry ${safeRef}] ${safeSubjectType} — ${safeCompany}`;

  const textLines = [
    'AQUAGEN — NEW COMMERCIAL ENQUIRY',
    '==================================',
    `Reference: ${enquiry.reference}`,
    `Submitted (UTC): ${enquiry.createdAt}`,
    `Full Name: ${enquiry.fullName}`,
    `Business Email: ${enquiry.email}`,
    `Company: ${enquiry.company}`,
    `Role / Designation: ${enquiry.role ?? 'Not provided'}`,
    `Enquiry Type: ${enquiry.enquiryType}`,
    `Geographic Region: ${enquiry.region ?? 'Not specified'}`,
  ];

  if (enquiry.technicalContext) {
    textLines.push('', 'Configured Scope Framing:', enquiry.technicalContext);
  }

  textLines.push('', 'Message:', enquiry.message);

  const technicalContextHtml = enquiry.technicalContext
    ? `<div style="margin-top: 20px; padding: 14px 16px; border: 1px solid #DBEAFE; background-color: #EFF6FF; border-radius: 6px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #1D4ED8; font-weight: 700; margin-bottom: 6px;">Configured Scope Framing</div>
            <div style="font-size: 13px; line-height: 1.55; color: #0B1424; white-space: pre-wrap;">${escapeHtml(enquiry.technicalContext)}</div>
          </div>`
    : '';

  const html = `<!doctype html>
<html lang="en">
  <body style="font-family: Arial, Helvetica, sans-serif; color: #0B1424; background-color: #F7F9FC; margin: 0; padding: 24px;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 640px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden;">
      <tr>
        <td style="background: #0A1930; color: #FFFFFF; padding: 20px 24px;">
          <div style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #93C5FD;">Aquagen Advisory</div>
          <h1 style="margin: 6px 0 0; font-size: 20px; font-weight: 600;">New Commercial Enquiry</h1>
        </td>
      </tr>
      <tr>
        <td style="padding: 24px;">
          <table width="100%" cellpadding="6" cellspacing="0" style="border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="width: 170px; color: #64748B; font-weight: 600;">Reference</td>
              <td style="color: #0B1424; font-family: monospace;">${escapeHtml(enquiry.reference)}</td>
            </tr>
            <tr>
              <td style="color: #64748B; font-weight: 600;">Submitted (UTC)</td>
              <td style="color: #0B1424;">${escapeHtml(enquiry.createdAt)}</td>
            </tr>
            <tr>
              <td style="color: #64748B; font-weight: 600;">Full Name</td>
              <td style="color: #0B1424;">${escapeHtml(enquiry.fullName)}</td>
            </tr>
            <tr>
              <td style="color: #64748B; font-weight: 600;">Business Email</td>
              <td style="color: #0B1424;">${escapeHtml(enquiry.email)}</td>
            </tr>
            <tr>
              <td style="color: #64748B; font-weight: 600;">Company</td>
              <td style="color: #0B1424;">${escapeHtml(enquiry.company)}</td>
            </tr>
            <tr>
              <td style="color: #64748B; font-weight: 600;">Role / Designation</td>
              <td style="color: #0B1424;">${escapeHtml(enquiry.role ?? 'Not provided')}</td>
            </tr>
            <tr>
              <td style="color: #64748B; font-weight: 600;">Enquiry Type</td>
              <td style="color: #0B1424;">${escapeHtml(enquiry.enquiryType)}</td>
            </tr>
            <tr>
              <td style="color: #64748B; font-weight: 600;">Geographic Region</td>
              <td style="color: #0B1424;">${escapeHtml(enquiry.region ?? 'Not specified')}</td>
            </tr>
          </table>
          ${technicalContextHtml}
          <div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid #E2E8F0;">
            <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748B; margin-bottom: 8px;">Message</div>
            <div style="font-size: 14px; line-height: 1.6; color: #0B1424; white-space: pre-wrap;">${escapeHtml(enquiry.message)}</div>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    from: sanitizeHeaderValue(smtp.fromEmail),
    to: sanitizeHeaderValue(smtp.toEmail),
    replyTo: sanitizeHeaderValue(enquiry.email),
    subject,
    text: textLines.join('\n'),
    html,
  };
}

export function createEmailService(options: {
  smtpConfig: SmtpConfig;
  transport: EmailTransport | null;
}): EmailService {
  const { smtpConfig, transport } = options;

  return {
    isConfigured() {
      return transport !== null;
    },
    async sendEnquiryNotification(enquiry: EnquiryRecord): Promise<EmailSendResult> {
      if (!transport) {
        return { sent: false, errorCategory: 'UNCONFIGURED' };
      }

      try {
        const message = buildEnquiryEmail(enquiry, smtpConfig);
        await transport.sendMail(message);
        return { sent: true };
      } catch (err) {
        return {
          sent: false,
          errorCategory: categorizeEmailError(err),
        };
      }
    },
  };
}
