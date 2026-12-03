import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import {
  createRequireAdminAuth,
  getAdminAuthMode,
  hashAdminPasscode,
  signAdminToken,
  verifyConstantTimePasscode,
  verifyScryptHash,
} from './auth.ts';
import { isSmtpConfigured, loadConfig } from './config.ts';
import type { ServerConfig } from './config.ts';
import { createEnquiryStore, openDatabase } from './db.ts';
import type { EnquiryRecord, EnquiryStore } from './db.ts';
import { createEmailService, createNodemailerTransport } from './emailService.ts';
import type { EmailService, EmailTransport } from './emailService.ts';
import { createRateLimiter } from './rateLimit.ts';
import type { RateLimiterMiddleware } from './rateLimit.ts';
import { calculateNextRetryIso } from './retryWorker.ts';
import {
  validateAdminPasscodeInput,
  validateAdminPatchInput,
  validateAndNormalizeEnquiry,
  validateStatusLookupInput,
} from './validation.ts';

export interface CreateAppOptions {
  config?: ServerConfig;
  store?: EnquiryStore;
  emailService?: EmailService;
  emailTransport?: EmailTransport | null;
  contactRateLimitMax?: number;
  contactRateLimitWindowMs?: number;
  healthRateLimitMax?: number;
  statusRateLimitMax?: number;
  adminAuthRateLimitMax?: number;
}

export interface AquagenServerContext {
  app: Express;
  config: ServerConfig;
  store: EnquiryStore;
  emailService: EmailService;
  contactLimiter: RateLimiterMiddleware;
  healthLimiter: RateLimiterMiddleware;
  statusLimiter: RateLimiterMiddleware;
  adminAuthLimiter: RateLimiterMiddleware;
  dispose: () => void;
}

const REFERENCE_PARAM_PATTERN = /^AQG-\d{8}-[A-F0-9]{6}$/;

function sanitizeCsvCell(rawValue: string | number | null | undefined): string {
  const str = rawValue === null || rawValue === undefined ? '' : String(rawValue);
  const needsFormulaNeutralization = /^[=+\-@\t\r]/.test(str);
  const safeStr = needsFormulaNeutralization ? `'${str}` : str;
  const escaped = safeStr.replace(/"/g, '""');
  return `"${escaped}"`;
}

function buildEnquiriesCsv(records: EnquiryRecord[]): string {
  const headers = [
    'Reference',
    'Created At (UTC)',
    'Updated At (UTC)',
    'Full Name',
    'Business Email',
    'Company',
    'Role',
    'Enquiry Type',
    'Region',
    'Processing Status',
    'Email Delivery Status',
    'Attempt Count',
    'Technical Context',
    'Message',
    'Advisory Notes',
  ];

  const rows = records.map((r) =>
    [
      r.reference,
      r.createdAt,
      r.updatedAt ?? '',
      r.fullName,
      r.email,
      r.company,
      r.role ?? '',
      r.enquiryType,
      r.region ?? '',
      r.processingStatus,
      r.emailDeliveryStatus,
      r.attemptCount,
      r.technicalContext ?? '',
      r.message,
      r.advisoryNotes ?? '',
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );

  return [headers.map(sanitizeCsvCell).join(','), ...rows].join('\r\n');
}

function requireJsonContentType(req: Request, res: Response, next: NextFunction) {
  if (!req.is('application/json')) {
    res.status(415).json({
      success: false,
      message: 'Unsupported Content-Type. Expected application/json.',
    });
    return;
  }
  next();
}

function createStrictJsonParser(limit: string = '32kb') {
  const parser = express.json({ limit, strict: true });
  return (req: Request, res: Response, next: NextFunction) => {
    parser(req, res, (err?: unknown) => {
      if (!err) {
        next();
        return;
      }
      const errObj = err as { type?: string; status?: number };
      if (errObj.type === 'entity.too.large' || errObj.status === 413) {
        res.status(413).json({
          success: false,
          message: 'Payload exceeds the maximum allowed size.',
        });
        return;
      }
      res.status(400).json({
        success: false,
        message: 'Malformed JSON request body.',
      });
    });
  };
}

export function createApp(options: CreateAppOptions = {}): AquagenServerContext {
  const config = options.config ?? loadConfig();
  const db = options.store ? null : openDatabase(config.databasePath);
  const store = options.store ?? createEnquiryStore(db!);

  const resolvedTransport =
    options.emailTransport !== undefined
      ? options.emailTransport
      : isSmtpConfigured(config.smtp)
        ? createNodemailerTransport(config.smtp)
        : null;

  const emailService =
    options.emailService ??
    createEmailService({
      smtpConfig: config.smtp,
      transport: resolvedTransport,
    });

  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) {
    app.set('trust proxy', 1);
  }

  app.use((req: Request, res: Response, next: NextFunction) => {
    const incomingId = req.get('x-request-id');
    const requestId =
      incomingId && /^[A-Za-z0-9_-]{8,64}$/.test(incomingId) ? incomingId : crypto.randomUUID();
    res.setHeader('X-Request-Id', requestId);
    res.locals.requestId = requestId;
    next();
  });

  app.use(
    helmet({
      // Preview runs inside an iframe; avoid blocking legitimate framing with X-Frame-Options
      frameguard: false,
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  const allowedOriginsSet = new Set(config.allowedOrigins);
  const corsMiddleware = cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (allowedOriginsSet.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
    },
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
    maxAge: 600,
  });

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const originHeader = req.get('origin');
    const hostHeader = req.get('host');
    if (originHeader && hostHeader) {
      try {
        const originUrl = new URL(originHeader);
        if (originUrl.host === hostHeader) {
          allowedOriginsSet.add(originUrl.origin);
        }
      } catch {
        // Ignore invalid origin header; corsMiddleware will reject it
      }
    }

    corsMiddleware(req, res, (err?: unknown) => {
      if (err) {
        res.status(403).json({
          success: false,
          message: 'Origin is not permitted.',
        });
        return;
      }
      next();
    });
  });

  const healthLimiter = createRateLimiter({
    keyPrefix: 'health',
    windowMs: 60_000,
    maxRequests: options.healthRateLimitMax ?? 60,
    message: 'Too many health check requests.',
  });

  const contactLimiter = createRateLimiter({
    keyPrefix: 'contact',
    windowMs: options.contactRateLimitWindowMs ?? 15 * 60_000,
    maxRequests: options.contactRateLimitMax ?? 10,
    message: 'Too many enquiry submissions from this address. Please wait before trying again.',
  });

  const statusLimiter = createRateLimiter({
    keyPrefix: 'status',
    windowMs: 15 * 60_000,
    maxRequests: options.statusRateLimitMax ?? 25,
    message: 'Too many status verification attempts. Please try again shortly.',
  });

  const adminAuthLimiter = createRateLimiter({
    keyPrefix: 'admin-auth',
    windowMs: 15 * 60_000,
    maxRequests: options.adminAuthRateLimitMax ?? 8,
    message: 'Too many sign-in attempts. Please wait before trying again.',
  });

  const parseJson32k = createStrictJsonParser('32kb');
  const parseJson8k = createStrictJsonParser('8kb');
  const requireAdminAuth = createRequireAdminAuth(config, store);

  app.get('/api/health', healthLimiter, (_req: Request, res: Response) => {
    try {
      const dbOk = store.ping();
      if (!dbOk) {
        res.status(503).json({
          status: 'degraded',
          service: 'aquagen-api',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      res.status(200).json({
        status: 'ok',
        service: 'aquagen-api',
        timestamp: new Date().toISOString(),
        persistence: 'ready',
        emailTransport: emailService.isConfigured() ? 'configured' : 'unconfigured',
      });
    } catch {
      res.status(503).json({
        status: 'degraded',
        service: 'aquagen-api',
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.post(
    '/api/contact',
    contactLimiter,
    requireJsonContentType,
    parseJson32k,
    async (req: Request, res: Response) => {
      const validation = validateAndNormalizeEnquiry(req.body);
      if (!validation.ok) {
        res.status(validation.status).json({
          success: false,
          message: validation.message,
          errors: validation.errors,
        });
        return;
      }

      let storedRecord: EnquiryRecord;
      let deduplicated = false;
      try {
        const result = store.insertOrGetRecentDuplicate(validation.data);
        storedRecord = result.enquiry;
        deduplicated = result.deduplicated;
      } catch (err) {
        console.error('[contact] Database persistence error:', err instanceof Error ? err.name : 'UnknownError');
        res.status(500).json({
          success: false,
          message:
            'Unable to store your enquiry at the moment. Please try again shortly or email aquagen.ventures@gmail.com.',
        });
        return;
      }

      if (deduplicated) {
        const statusCode = storedRecord.emailDeliveryStatus === 'sent' ? 200 : 202;
        const duplicateMessage =
          storedRecord.emailDeliveryStatus === 'sent'
            ? `Your enquiry was already received under reference ${storedRecord.reference} and forwarded to our advisory team.`
            : storedRecord.emailDeliveryStatus === 'unconfigured'
              ? `Your enquiry was already recorded under reference ${storedRecord.reference}. Automated email delivery is not configured on this server; please reach us directly at ${config.smtp.toEmail} if urgent.`
              : `Your enquiry was already recorded under reference ${storedRecord.reference} and is queued for email notification retry.`;

        res.status(statusCode).json({
          success: true,
          persisted: true,
          deduplicated: true,
          emailDeliveryStatus: storedRecord.emailDeliveryStatus,
          reference: storedRecord.reference,
          message: duplicateMessage,
        });
        return;
      }

      if (!emailService.isConfigured()) {
        try {
          store.markDeliveryUnconfigured(storedRecord.id);
        } catch (err) {
          console.error('[contact] Failed to mark unconfigured delivery:', err instanceof Error ? err.name : 'UnknownError');
        }

        res.status(202).json({
          success: true,
          persisted: true,
          emailDeliveryStatus: 'unconfigured',
          reference: storedRecord.reference,
          message: `Your enquiry has been recorded under reference ${storedRecord.reference}, however outbound email notification is not configured on this server yet. Please also contact us directly at ${config.smtp.toEmail}.`,
        });
        return;
      }

      const attemptIso = new Date().toISOString();
      const sendResult = await emailService.sendEnquiryNotification(storedRecord);

      if (sendResult.sent) {
        try {
          store.markDeliverySent(storedRecord.id, 1, attemptIso);
        } catch (err) {
          console.error('[contact] Failed to update sent status:', err instanceof Error ? err.name : 'UnknownError');
        }

        res.status(201).json({
          success: true,
          persisted: true,
          emailDeliveryStatus: 'sent',
          reference: storedRecord.reference,
          message: 'Your enquiry has been received and our advisory team has been notified.',
        });
        return;
      }

      const errorCategory = sendResult.errorCategory ?? 'TRANSPORT_ERROR';
      const isExhausted = 1 >= config.emailRetryMaxAttempts;
      const nextRetryIso = calculateNextRetryIso(1, config.emailRetryMaxAttempts, new Date());

      try {
        store.markDeliveryFailed(
          storedRecord.id,
          1,
          errorCategory,
          attemptIso,
          nextRetryIso,
          isExhausted ? 'requires_manual_followup' : 'retry_scheduled'
        );
      } catch (err) {
        console.error('[contact] Failed to record delivery error:', err instanceof Error ? err.name : 'UnknownError');
      }

      console.warn(
        `[contact] Email delivery failed for enquiry ${storedRecord.reference} (category: ${errorCategory}).`
      );

      res.status(202).json({
        success: true,
        persisted: true,
        emailDeliveryStatus: 'failed',
        reference: storedRecord.reference,
        message: `Your enquiry has been recorded under reference ${storedRecord.reference}, though immediate email delivery could not be completed and has been queued for retry. For urgent matters, please email ${config.smtp.toEmail}.`,
      });
    }
  );

  // Authenticated Reference Status Lookup (requires matching Reference ID + Business Email; returns no PII)
  app.post(
    '/api/contact/status',
    statusLimiter,
    requireJsonContentType,
    parseJson8k,
    (req: Request, res: Response) => {
      const validation = validateStatusLookupInput(req.body);
      if (!validation.ok) {
        res.status(validation.status).json({
          success: false,
          message: validation.message,
          errors: validation.errors,
        });
        return;
      }

      const record = store.getByReference(validation.data.reference);
      if (!record || record.email.toLowerCase() !== validation.data.email.toLowerCase()) {
        res.status(404).json({
          success: false,
          message: 'No enquiry matching that Reference ID and Business Email was found.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        enquiry: {
          reference: record.reference,
          enquiryType: record.enquiryType,
          region: record.region,
          processingStatus: record.processingStatus,
          emailDeliveryStatus: record.emailDeliveryStatus,
          attemptCount: record.attemptCount,
          submittedAt: record.createdAt,
          updatedAt: record.updatedAt ?? record.createdAt,
        },
      });
    }
  );

  // Advisory Desk Auth Status (never discloses passcodes or hashes)
  app.get('/api/admin/auth/status', healthLimiter, (_req: Request, res: Response) => {
    const mode = getAdminAuthMode(config, store);
    res.status(200).json({
      success: true,
      mode,
      requiresSetup: mode === 'unclaimed',
      emailConfigured: emailService.isConfigured(),
    });
  });

  // First-Run Advisory Desk Passcode Setup (atomically claims initial passcode when ADMIN_PASSCODE env is unset)
  app.post(
    '/api/admin/auth/setup',
    adminAuthLimiter,
    requireJsonContentType,
    parseJson8k,
    (req: Request, res: Response) => {
      const currentMode = getAdminAuthMode(config, store);
      if (currentMode !== 'unclaimed') {
        res.status(409).json({
          success: false,
          message: 'Advisory desk passcode has already been configured. Please sign in.',
        });
        return;
      }

      const validation = validateAdminPasscodeInput(req.body, { isInitialSetup: true });
      if (!validation.ok) {
        res.status(validation.status).json({
          success: false,
          message: validation.message,
          errors: validation.errors,
        });
        return;
      }

      const hashed = hashAdminPasscode(validation.data.passcode);
      const claimed = store.claimAdminCredentialHash(hashed);
      if (!claimed) {
        res.status(409).json({
          success: false,
          message: 'Advisory desk passcode was just claimed. Please sign in.',
        });
        return;
      }

      const token = signAdminToken(config.sessionSecret, 'claimed');
      res.status(201).json({
        success: true,
        token,
        mode: 'claimed',
        message: 'Advisory desk passcode initialized and signed in.',
      });
    }
  );

  // Advisory Desk Sign-In
  app.post(
    '/api/admin/auth/login',
    adminAuthLimiter,
    requireJsonContentType,
    parseJson8k,
    (req: Request, res: Response) => {
      const currentMode = getAdminAuthMode(config, store);
      if (currentMode === 'unclaimed') {
        res.status(409).json({
          success: false,
          requiresSetup: true,
          message: 'Advisory desk passcode is not set up yet. Complete initial setup first.',
        });
        return;
      }

      const validation = validateAdminPasscodeInput(req.body, { isInitialSetup: false });
      if (!validation.ok) {
        res.status(validation.status).json({
          success: false,
          message: validation.message,
          errors: validation.errors,
        });
        return;
      }

      let valid = false;
      if (currentMode === 'env') {
        valid = verifyConstantTimePasscode(validation.data.passcode, config.adminPasscode);
      } else {
        const storedHash = store.getAdminCredentialHash();
        valid = storedHash ? verifyScryptHash(validation.data.passcode, storedHash) : false;
      }

      if (!valid) {
        res.status(401).json({
          success: false,
          message: 'Invalid advisory desk passcode.',
        });
        return;
      }

      const token = signAdminToken(config.sessionSecret, currentMode);
      res.status(200).json({
        success: true,
        token,
        mode: currentMode,
      });
    }
  );

  // Authenticated Advisory Desk Routes
  app.get('/api/admin/enquiries', requireAdminAuth, (req: Request, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const enquiryType = typeof req.query.enquiryType === 'string' ? req.query.enquiryType : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const limitRaw = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : 50;
    const offsetRaw = typeof req.query.offset === 'string' ? Number.parseInt(req.query.offset, 10) : 0;

    const result = store.listEnquiries({
      status,
      enquiryType,
      region,
      search,
      limit: Number.isFinite(limitRaw) ? limitRaw : 50,
      offset: Number.isFinite(offsetRaw) ? offsetRaw : 0,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  });

  app.get('/api/admin/enquiries/export', requireAdminAuth, (req: Request, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const enquiryType = typeof req.query.enquiryType === 'string' ? req.query.enquiryType : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;

    const result = store.listEnquiries({
      status,
      enquiryType,
      region,
      search,
      limit: 200,
      offset: 0,
    });

    const csvContent = buildEnquiriesCsv(result.items);
    const dateSlug = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="aquagen-enquiries-${dateSlug}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(csvContent);
  });

  app.get('/api/admin/enquiries/:reference/audit', requireAdminAuth, (req: Request, res: Response) => {
    const reference = String(req.params.reference || '').toUpperCase();
    if (!REFERENCE_PARAM_PATTERN.test(reference)) {
      res.status(400).json({
        success: false,
        message: 'Invalid enquiry reference format.',
      });
      return;
    }

    const record = store.getByReference(reference);
    if (!record) {
      res.status(404).json({
        success: false,
        message: 'Enquiry reference not found.',
      });
      return;
    }

    const entries = store.getAuditTrail(reference);
    res.status(200).json({
      success: true,
      reference,
      entries,
    });
  });

  app.patch(
    '/api/admin/enquiries/:reference',
    requireAdminAuth,
    requireJsonContentType,
    parseJson8k,
    (req: Request, res: Response) => {
      const reference = String(req.params.reference || '').toUpperCase();
      if (!REFERENCE_PARAM_PATTERN.test(reference)) {
        res.status(400).json({
          success: false,
          message: 'Invalid enquiry reference format.',
        });
        return;
      }

      const validation = validateAdminPatchInput(req.body);
      if (!validation.ok) {
        res.status(validation.status).json({
          success: false,
          message: validation.message,
          errors: validation.errors,
        });
        return;
      }

      const actor = typeof res.locals.adminActor === 'string' ? res.locals.adminActor : 'admin';
      const updated = store.updateAdvisoryWorkflow(reference, {
        ...validation.data,
        actor,
      });

      if (!updated) {
        res.status(404).json({
          success: false,
          message: 'Enquiry reference not found.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        enquiry: updated,
      });
    }
  );

  app.post('/api/admin/enquiries/:reference/retry-email', requireAdminAuth, async (req: Request, res: Response) => {
    const reference = String(req.params.reference || '').toUpperCase();
    if (!REFERENCE_PARAM_PATTERN.test(reference)) {
      res.status(400).json({
        success: false,
        message: 'Invalid enquiry reference format.',
      });
      return;
    }

    const record = store.getByReference(reference);
    if (!record) {
      res.status(404).json({
        success: false,
        message: 'Enquiry reference not found.',
      });
      return;
    }

    if (!emailService.isConfigured()) {
      res.status(409).json({
        success: false,
        message: 'Outbound SMTP transport is not configured on this server.',
      });
      return;
    }

    const nextAttempt = record.attemptCount + 1;
    const attemptIso = new Date().toISOString();
    const result = await emailService.sendEnquiryNotification(record);

    if (result.sent) {
      store.markDeliverySent(record.id, nextAttempt, attemptIso);
      const refreshed = store.getByReference(reference);
      res.status(200).json({
        success: true,
        sent: true,
        enquiry: refreshed,
      });
      return;
    }

    const category = result.errorCategory ?? 'TRANSPORT_ERROR';
    const isExhausted = nextAttempt >= config.emailRetryMaxAttempts;
    const nextRetryIso = calculateNextRetryIso(nextAttempt, config.emailRetryMaxAttempts, new Date());
    store.markDeliveryFailed(
      record.id,
      nextAttempt,
      category,
      attemptIso,
      nextRetryIso,
      isExhausted ? 'requires_manual_followup' : 'retry_scheduled'
    );

    const refreshed = store.getByReference(reference);
    res.status(502).json({
      success: false,
      sent: false,
      errorCategory: category,
      message: `Email retry attempt failed (${category}).`,
      enquiry: refreshed,
    });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found.',
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[server] Unhandled error:', err instanceof Error ? err.name : 'UnknownError');
    if (res.headersSent) return;
    res.status(500).json({
      success: false,
      message: 'An unexpected server error occurred.',
    });
  });

  return {
    app,
    config,
    store,
    emailService,
    contactLimiter,
    healthLimiter,
    statusLimiter,
    adminAuthLimiter,
    dispose: () => {
      contactLimiter.dispose();
      healthLimiter.dispose();
      statusLimiter.dispose();
      adminAuthLimiter.dispose();
      if (!options.store) {
        store.close();
      }
    },
  };
}
