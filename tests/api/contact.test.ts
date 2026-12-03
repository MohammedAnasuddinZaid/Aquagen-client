import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../server/app.ts';
import type { AquagenServerContext } from '../../server/app.ts';
import { loadConfig } from '../../server/config.ts';
import { createEnquiryStore, openDatabase } from '../../server/db.ts';
import { createEmailService } from '../../server/emailService.ts';
import type { EmailMessagePayload, EmailTransport } from '../../server/emailService.ts';
import { processPendingEmailRetries } from '../../server/retryWorker.ts';

function createTestContext(options: {
  transport?: EmailTransport | null;
  contactRateLimitMax?: number;
  emailRetryMaxAttempts?: number;
} = {}): AquagenServerContext {
  const baseConfig = loadConfig({
    NODE_ENV: 'test',
    PORT: '3000',
    DATABASE_PATH: ':memory:',
    SMTP_HOST: 'smtp.example.com',
    SMTP_PORT: '587',
    SMTP_USER: 'notifications@example.com',
    SMTP_PASS: 'test-secret',
    CONTACT_TO_EMAIL: 'aquagen.ventures@gmail.com',
    CONTACT_FROM_EMAIL: 'Aquagen <notifications@example.com>',
    EMAIL_RETRY_MAX_ATTEMPTS: String(options.emailRetryMaxAttempts ?? 3),
  });

  return createApp({
    config: baseConfig,
    emailTransport: options.transport === undefined ? null : options.transport,
    contactRateLimitMax: options.contactRateLimitMax ?? 50,
  });
}

const VALID_PAYLOAD = {
  fullName: 'Jordan Vance',
  email: 'jordan.vance@example-datacenter.com',
  company: 'Meridian Compute Partners',
  role: 'VP Infrastructure',
  enquiryType: 'Data Center Operator / Builder',
  region: 'North America',
  message: 'Evaluating waterless liquid cooling retrofits for 90 kW/rack halls in Texas.',
};

describe('Aquagen Backend API', () => {
  const activeContexts: AquagenServerContext[] = [];

  afterEach(() => {
    while (activeContexts.length > 0) {
      activeContexts.pop()?.dispose();
    }
  });

  it('GET /api/health returns safe application status without exposing secrets', async () => {
    const ctx = createTestContext({ transport: null });
    activeContexts.push(ctx);

    const res = await request(ctx.app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('aquagen-api');
    expect(res.body.persistence).toBe('ready');
    expect(res.body.emailTransport).toBe('unconfigured');
    expect(JSON.stringify(res.body)).not.toContain('test-secret');
    expect(JSON.stringify(res.body)).not.toContain('DATABASE_PATH');
  });

  it('POST /api/contact accepts, persists, and sends escaped email when transport succeeds', async () => {
    const sentMessages: EmailMessagePayload[] = [];
    const mockTransport: EmailTransport = {
      async sendMail(payload) {
        sentMessages.push(payload);
      },
    };

    const ctx = createTestContext({ transport: mockTransport });
    activeContexts.push(ctx);

    const payloadWithInjectionAttempt = {
      ...VALID_PAYLOAD,
      fullName: 'Jordan <script>alert(1)</script>\r\nBcc: evil@example.com',
      message: 'Need thermal retrofit evaluation for <img src=x onerror=alert(1)> facility.',
    };

    const res = await request(ctx.app)
      .post('/api/contact')
      .set('Content-Type', 'application/json')
      .send(payloadWithInjectionAttempt);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.persisted).toBe(true);
    expect(res.body.emailDeliveryStatus).toBe('sent');
    expect(res.body.reference).toMatch(/^AQG-\d{8}-[A-F0-9]{6}$/);

    const stored = ctx.store.getByReference(res.body.reference);
    expect(stored).not.toBeNull();
    expect(stored?.emailDeliveryStatus).toBe('sent');
    expect(stored?.processingStatus).toBe('notified');
    expect(stored?.attemptCount).toBe(1);

    expect(sentMessages).toHaveLength(1);
    expect(sentMessages[0].to).toBe('aquagen.ventures@gmail.com');
    expect(sentMessages[0].from).toBe('Aquagen <notifications@example.com>');
    expect(sentMessages[0].replyTo).toBe('jordan.vance@example-datacenter.com');
    expect(sentMessages[0].subject).not.toMatch(/[\r\n]/);
    expect(sentMessages[0].html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(sentMessages[0].html).not.toContain('<script>');
  });

  it('rejects missing required fields, invalid emails, unsupported enquiryType, and invalid region', async () => {
    const ctx = createTestContext();
    activeContexts.push(ctx);

    const res = await request(ctx.app)
      .post('/api/contact')
      .set('Content-Type', 'application/json')
      .send({
        fullName: '',
        email: 'not-an-email',
        company: 'A',
        enquiryType: 'Invalid Category',
        region: 'Antarctica',
        message: 'short',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.fullName).toBeDefined();
    expect(res.body.errors.email).toBeDefined();
    expect(res.body.errors.company).toBeDefined();
    expect(res.body.errors.enquiryType).toBeDefined();
    expect(res.body.errors.region).toBeDefined();
    expect(res.body.errors.message).toBeDefined();
  });

  it('rejects oversized message (>4000 chars) and oversized payload (>32kb)', async () => {
    const ctx = createTestContext();
    activeContexts.push(ctx);

    const tooLongMessageRes = await request(ctx.app)
      .post('/api/contact')
      .set('Content-Type', 'application/json')
      .send({
        ...VALID_PAYLOAD,
        message: 'x'.repeat(4005),
      });

    expect(tooLongMessageRes.status).toBe(400);
    expect(tooLongMessageRes.body.errors.message).toBeDefined();

    const oversizedBodyRes = await request(ctx.app)
      .post('/api/contact')
      .set('Content-Type', 'application/json')
      .send({
        ...VALID_PAYLOAD,
        message: 'x'.repeat(40_000),
      });

    expect(oversizedBodyRes.status).toBe(413);
    expect(oversizedBodyRes.body.success).toBe(false);
  });

  it('rejects malformed JSON and unsupported Content-Type', async () => {
    const ctx = createTestContext();
    activeContexts.push(ctx);

    const badJsonRes = await request(ctx.app)
      .post('/api/contact')
      .set('Content-Type', 'application/json')
      .send('{"fullName": "Broken');

    expect(badJsonRes.status).toBe(400);
    expect(badJsonRes.body.success).toBe(false);

    const badTypeRes = await request(ctx.app)
      .post('/api/contact')
      .set('Content-Type', 'text/plain')
      .send('fullName=Test');

    expect(badTypeRes.status).toBe(415);
    expect(badTypeRes.body.success).toBe(false);
  });

  it('rejects honeypot submissions without storing or emailing', async () => {
    const sendMail = vi.fn();
    const ctx = createTestContext({ transport: { sendMail } });
    activeContexts.push(ctx);

    const res = await request(ctx.app)
      .post('/api/contact')
      .set('Content-Type', 'application/json')
      .send({
        ...VALID_PAYLOAD,
        website: 'https://spam-bot.example.com',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('enforces rate limits on POST /api/contact', async () => {
    const ctx = createTestContext({ contactRateLimitMax: 2 });
    activeContexts.push(ctx);

    const r1 = await request(ctx.app).post('/api/contact').send(VALID_PAYLOAD);
    const r2 = await request(ctx.app)
      .post('/api/contact')
      .send({ ...VALID_PAYLOAD, message: 'Second distinct technical inquiry message here.' });
    const r3 = await request(ctx.app)
      .post('/api/contact')
      .send({ ...VALID_PAYLOAD, message: 'Third distinct technical inquiry message here.' });

    expect(r1.status).toBe(202);
    expect(r2.status).toBe(202);
    expect(r3.status).toBe(429);
    expect(r3.headers['retry-after']).toBeDefined();
  });

  it('handles unconfigured email transport truthfully without claiming delivery', async () => {
    const ctx = createTestContext({ transport: null });
    activeContexts.push(ctx);

    const res = await request(ctx.app).post('/api/contact').send(VALID_PAYLOAD);

    expect(res.status).toBe(202);
    expect(res.body.success).toBe(true);
    expect(res.body.persisted).toBe(true);
    expect(res.body.emailDeliveryStatus).toBe('unconfigured');
    expect(res.body.message).toContain('not configured');

    const stored = ctx.store.getByReference(res.body.reference);
    expect(stored?.emailDeliveryStatus).toBe('unconfigured');
    expect(stored?.processingStatus).toBe('accepted');
  });

  it('persists enquiry and schedules bounded retries when email transport fails', async () => {
    let shouldFail = true;
    const failingTransport: EmailTransport = {
      async sendMail() {
        if (shouldFail) {
          const err = new Error('Connection timed out') as Error & { code?: string };
          err.code = 'ETIMEDOUT';
          throw err;
        }
      },
    };

    const ctx = createTestContext({
      transport: failingTransport,
      emailRetryMaxAttempts: 3,
    });
    activeContexts.push(ctx);

    const res = await request(ctx.app).post('/api/contact').send(VALID_PAYLOAD);

    expect(res.status).toBe(202);
    expect(res.body.success).toBe(true);
    expect(res.body.persisted).toBe(true);
    expect(res.body.emailDeliveryStatus).toBe('failed');
    expect(res.body.message).toContain('queued for retry');

    const storedAfterFailure = ctx.store.getByReference(res.body.reference);
    expect(storedAfterFailure?.emailDeliveryStatus).toBe('failed');
    expect(storedAfterFailure?.processingStatus).toBe('retry_scheduled');
    expect(storedAfterFailure?.lastDeliveryErrorCategory).toBe('CONNECTION_TIMEOUT');
    expect(storedAfterFailure?.attemptCount).toBe(1);

    // Simulate retry time reached and transport recovery
    shouldFail = false;
    const futureNow = new Date(Date.now() + 120_000);
    const retryResult = await processPendingEmailRetries({
      store: ctx.store,
      emailService: ctx.emailService,
      maxAttempts: 3,
      now: futureNow,
    });

    expect(retryResult.processed).toBe(1);
    expect(retryResult.sent).toBe(1);

    const recovered = ctx.store.getByReference(res.body.reference);
    expect(recovered?.emailDeliveryStatus).toBe('sent');
    expect(recovered?.processingStatus).toBe('notified');
    expect(recovered?.attemptCount).toBe(2);
  });

  it('stops retrying after maxAttempts and marks requires_manual_followup', async () => {
    const alwaysFailTransport: EmailTransport = {
      async sendMail() {
        const err = new Error('Auth failed') as Error & { code?: string };
        err.code = 'EAUTH';
        throw err;
      },
    };

    const ctx = createTestContext({
      transport: alwaysFailTransport,
      emailRetryMaxAttempts: 2,
    });
    activeContexts.push(ctx);

    const res = await request(ctx.app).post('/api/contact').send(VALID_PAYLOAD);
    expect(res.status).toBe(202);

    const retryResult = await processPendingEmailRetries({
      store: ctx.store,
      emailService: ctx.emailService,
      maxAttempts: 2,
      now: new Date(Date.now() + 120_000),
    });

    expect(retryResult.exhausted).toBe(1);
    const finalRecord = ctx.store.getByReference(res.body.reference);
    expect(finalRecord?.processingStatus).toBe('requires_manual_followup');
    expect(finalRecord?.attemptCount).toBe(2);
    expect(finalRecord?.nextRetryAt).toBeNull();
  });

  it('deduplicates identical rapid submissions without sending duplicate emails', async () => {
    const sendMail = vi.fn().mockResolvedValue(undefined);
    const ctx = createTestContext({ transport: { sendMail } });
    activeContexts.push(ctx);

    const first = await request(ctx.app).post('/api/contact').send(VALID_PAYLOAD);
    const second = await request(ctx.app).post('/api/contact').send(VALID_PAYLOAD);

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.body.deduplicated).toBe(true);
    expect(second.body.reference).toBe(first.body.reference);
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it('handles database failures safely without leaking internal details', async () => {
    const db = openDatabase(':memory:');
    const baseStore = createEnquiryStore(db);
    const brokenStore = {
      ...baseStore,
      insertOrGetRecentDuplicate() {
        throw new Error('SQLITE_CONSTRAINT /secret/path/aquagen.db');
      },
    };

    const emailService = createEmailService({
      smtpConfig: loadConfig().smtp,
      transport: null,
    });

    const ctx = createApp({ store: brokenStore, emailService });
    activeContexts.push(ctx);

    const res = await request(ctx.app).post('/api/contact').send(VALID_PAYLOAD);

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(JSON.stringify(res.body)).not.toContain('SQLITE_CONSTRAINT');
    expect(JSON.stringify(res.body)).not.toContain('/secret/path');
    baseStore.close();
  });

  it('returns X-Request-Id header and verifies status lookup via Reference ID + Business Email without leaking PII', async () => {
    const sentMessages: EmailMessagePayload[] = [];
    const ctx = createTestContext({
      transport: {
        async sendMail(payload) {
          sentMessages.push(payload);
        },
      },
    });
    activeContexts.push(ctx);

    const submitRes = await request(ctx.app)
      .post('/api/contact')
      .set('Content-Type', 'application/json')
      .send({
        ...VALID_PAYLOAD,
        technicalContext: '95 kW/rack | Zero-WUE | <script>check</script>',
      });

    expect(submitRes.status).toBe(201);
    expect(submitRes.headers['x-request-id']).toBeDefined();
    expect(sentMessages[0].html).toContain('Configured Scope Framing');
    expect(sentMessages[0].html).toContain('&lt;script&gt;check&lt;/script&gt;');

    const statusOk = await request(ctx.app)
      .post('/api/contact/status')
      .set('Content-Type', 'application/json')
      .send({
        reference: submitRes.body.reference,
        email: VALID_PAYLOAD.email.toUpperCase(),
      });

    expect(statusOk.status).toBe(200);
    expect(statusOk.body.success).toBe(true);
    expect(statusOk.body.enquiry.reference).toBe(submitRes.body.reference);
    expect(statusOk.body.enquiry.processingStatus).toBe('notified');
    expect(statusOk.body.enquiry.email).toBeUndefined();
    expect(statusOk.body.enquiry.message).toBeUndefined();

    const wrongEmail = await request(ctx.app)
      .post('/api/contact/status')
      .set('Content-Type', 'application/json')
      .send({
        reference: submitRes.body.reference,
        email: 'other@example.com',
      });

    expect(wrongEmail.status).toBe(404);
    expect(wrongEmail.body.success).toBe(false);
  });

  it('supports atomic first-run admin setup, authenticated triage, manual email retry, and CSV formula sanitization', async () => {
    let allowEmail = false;
    const sentMessages: EmailMessagePayload[] = [];
    const ctx = createTestContext({
      transport: {
        async sendMail(payload) {
          if (!allowEmail) {
            const err = new Error('Temporary timeout') as Error & { code?: string };
            err.code = 'ETIMEDOUT';
            throw err;
          }
          sentMessages.push(payload);
        },
      },
    });
    activeContexts.push(ctx);

    // Initially unclaimed
    const statusBefore = await request(ctx.app).get('/api/admin/auth/status');
    expect(statusBefore.status).toBe(200);
    expect(statusBefore.body.requiresSetup).toBe(true);

    // Unauthenticated access rejected
    const unauthRes = await request(ctx.app).get('/api/admin/enquiries');
    expect(unauthRes.status).toBe(401);

    // Submit an enquiry containing CSV formula characters
    const submitRes = await request(ctx.app).post('/api/contact').send({
      ...VALID_PAYLOAD,
      company: '=HYPERLINK("http://evil.example","Click")',
    });
    expect(submitRes.status).toBe(202);
    const ref = submitRes.body.reference;

    // Claim initial admin passcode
    const setupRes = await request(ctx.app)
      .post('/api/admin/auth/setup')
      .set('Content-Type', 'application/json')
      .send({ passcode: 'aquagen-strong-2026' });

    expect(setupRes.status).toBe(201);
    expect(setupRes.body.token).toBeDefined();

    // Second setup attempt must be blocked cleanly
    const secondSetup = await request(ctx.app)
      .post('/api/admin/auth/setup')
      .set('Content-Type', 'application/json')
      .send({ passcode: 'another-passcode-123' });
    expect(secondSetup.status).toBe(409);

    // Wrong login fails; valid login succeeds
    const badLogin = await request(ctx.app)
      .post('/api/admin/auth/login')
      .set('Content-Type', 'application/json')
      .send({ passcode: 'wrong-passcode' });
    expect(badLogin.status).toBe(401);

    const loginRes = await request(ctx.app)
      .post('/api/admin/auth/login')
      .set('Content-Type', 'application/json')
      .send({ passcode: 'aquagen-strong-2026' });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token as string;

    // List enquiries
    const listRes = await request(ctx.app)
      .get('/api/admin/enquiries')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items).toHaveLength(1);
    expect(listRes.body.summary.total).toBe(1);

    // Update workflow status & notes
    const patchRes = await request(ctx.app)
      .patch(`/api/admin/enquiries/${ref}`)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ processingStatus: 'qualified', advisoryNotes: 'Matched with dry-cooler partner.' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.enquiry.processingStatus).toBe('qualified');
    expect(patchRes.body.enquiry.advisoryNotes).toBe('Matched with dry-cooler partner.');

    // Trigger manual email retry once SMTP recovers
    allowEmail = true;
    const retryRes = await request(ctx.app)
      .post(`/api/admin/enquiries/${ref}/retry-email`)
      .set('Authorization', `Bearer ${token}`);
    expect(retryRes.status).toBe(200);
    expect(retryRes.body.sent).toBe(true);
    expect(sentMessages).toHaveLength(1);

    // Check audit history recorded actions
    const auditRes = await request(ctx.app)
      .get(`/api/admin/enquiries/${ref}/audit`)
      .set('Authorization', `Bearer ${token}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.entries.length).toBeGreaterThanOrEqual(3);

    // Export CSV and verify formula-injection neutralization
    const csvRes = await request(ctx.app)
      .get('/api/admin/enquiries/export')
      .set('Authorization', `Bearer ${token}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain(`"'=HYPERLINK`);
  });
});
