import crypto from 'node:crypto';
import path from 'node:path';

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  toEmail: string;
  fromEmail: string;
}

export interface ServerConfig {
  port: number;
  nodeEnv: string;
  isProduction: boolean;
  trustProxy: boolean;
  databasePath: string;
  allowedOrigins: string[];
  smtp: SmtpConfig;
  emailRetryMaxAttempts: number;
  emailRetryPollMs: number;
  adminPasscode: string;
  sessionSecret: string;
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value.toLowerCase() === 'true' || value === '1';
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseAllowedOrigins(raw: string | undefined, appUrl: string | undefined, isProduction: boolean): string[] {
  const origins = new Set<string>();

  if (raw) {
    for (const part of raw.split(',')) {
      const trimmed = part.trim().replace(/\/+$/, '');
      if (trimmed) origins.add(trimmed);
    }
  }

  if (appUrl && appUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(appUrl);
      origins.add(parsed.origin);
    } catch {
      // Ignore malformed APP_URL placeholder
    }
  }

  if (!isProduction) {
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
    origins.add('http://localhost:5173');
    origins.add('http://127.0.0.1:5173');
  }

  return Array.from(origins);
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const nodeEnv = env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const runningBehindCloudProxy = Boolean(env.K_SERVICE || env.RENDER || env.FLY_APP_NAME);

  const defaultDatabasePath = env.VERCEL
    ? '/tmp/aquagen/aquagen.db'
    : path.resolve(process.cwd(), 'data', 'aquagen.db');

  return {
    port: parsePositiveInt(env.PORT, 3000),
    nodeEnv,
    isProduction,
    trustProxy: parseBoolean(env.TRUST_PROXY, Boolean(env.VERCEL) || runningBehindCloudProxy),
    databasePath: env.DATABASE_PATH?.trim() || defaultDatabasePath,
    allowedOrigins: parseAllowedOrigins(env.ALLOWED_ORIGINS, env.APP_URL, isProduction),
    smtp: {
      host: env.SMTP_HOST?.trim() || '',
      port: parsePositiveInt(env.SMTP_PORT, 587),
      secure: parseBoolean(env.SMTP_SECURE, false),
      user: env.SMTP_USER?.trim() || '',
      pass: env.SMTP_PASS || '',
      toEmail: env.CONTACT_TO_EMAIL?.trim() || 'aquagen.ventures@gmail.com',
      fromEmail: env.CONTACT_FROM_EMAIL?.trim() || '',
    },
    emailRetryMaxAttempts: parsePositiveInt(env.EMAIL_RETRY_MAX_ATTEMPTS, 3),
    emailRetryPollMs: parsePositiveInt(env.EMAIL_RETRY_POLL_MS, 60_000),
    adminPasscode: env.ADMIN_PASSCODE?.trim() || '',
    sessionSecret: env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex'),
  };
}

export function isSmtpConfigured(smtp: SmtpConfig): boolean {
  return Boolean(smtp.host && smtp.port > 0 && smtp.user && smtp.pass && smtp.fromEmail && smtp.toEmail);
}

export function getStartupDiagnostics(config: ServerConfig): string[] {
  const warnings: string[] = [];

  if (!isSmtpConfigured(config.smtp)) {
    warnings.push(
      'SMTP email transport is not configured. Enquiries will be durably stored with email_delivery_status="unconfigured", and callers will be informed truthfully.'
    );
  }

  if (config.isProduction && config.allowedOrigins.length === 0) {
    warnings.push(
      'ALLOWED_ORIGINS is empty in production. Only same-origin requests will be permitted across CORS checks.'
    );
  }

  if (process.env.VERCEL) {
    warnings.push(
      'Running on Vercel serverless. SQLite data in /tmp is ephemeral and not shared reliably across instances/cold starts. Use a managed persistent database for production durability.'
    );
  }

  return warnings;
}
