import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import type { NormalizedEnquiryInput, WorkflowStatus } from './validation.ts';

export type EmailDeliveryStatus = 'pending' | 'sent' | 'failed' | 'unconfigured';
export type ProcessingStatus = WorkflowStatus;

export interface EnquiryRecord {
  id: number;
  reference: string;
  fullName: string;
  email: string;
  company: string;
  role: string | null;
  enquiryType: string;
  region: string | null;
  message: string;
  technicalContext: string | null;
  advisoryNotes: string | null;
  payloadHash: string;
  emailDeliveryStatus: EmailDeliveryStatus;
  attemptCount: number;
  lastDeliveryErrorCategory: string | null;
  lastDeliveryAttemptAt: string | null;
  nextRetryAt: string | null;
  processingStatus: ProcessingStatus;
  createdAt: string;
  updatedAt: string | null;
}

export interface EnquiryAuditEntry {
  id: number;
  enquiryId: number;
  action: string;
  detail: string | null;
  actor: string;
  createdAt: string;
}

export interface EnquiryListFilter {
  status?: string;
  enquiryType?: string;
  region?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface EnquirySummaryStats {
  total: number;
  notified: number;
  inReview: number;
  qualified: number;
  retryScheduled: number;
  requiresFollowup: number;
  unconfigured: number;
}

interface EnquiryRow {
  id: number;
  reference: string;
  full_name: string;
  email: string;
  company: string;
  role: string | null;
  enquiry_type: string;
  region: string | null;
  message: string;
  technical_context: string | null;
  advisory_notes: string | null;
  payload_hash: string;
  email_delivery_status: EmailDeliveryStatus;
  attempt_count: number;
  last_delivery_error_category: string | null;
  last_delivery_attempt_at: string | null;
  next_retry_at: string | null;
  processing_status: ProcessingStatus;
  created_at: string;
  updated_at: string | null;
}

interface AuditRow {
  id: number;
  enquiry_id: number;
  action: string;
  detail: string | null;
  actor: string;
  created_at: string;
}

function mapRow(row: EnquiryRow): EnquiryRecord {
  return {
    id: row.id,
    reference: row.reference,
    fullName: row.full_name,
    email: row.email,
    company: row.company,
    role: row.role,
    enquiryType: row.enquiry_type,
    region: row.region,
    message: row.message,
    technicalContext: row.technical_context ?? null,
    advisoryNotes: row.advisory_notes ?? null,
    payloadHash: row.payload_hash,
    emailDeliveryStatus: row.email_delivery_status,
    attemptCount: row.attempt_count,
    lastDeliveryErrorCategory: row.last_delivery_error_category,
    lastDeliveryAttemptAt: row.last_delivery_attempt_at,
    nextRetryAt: row.next_retry_at,
    processingStatus: row.processing_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? null,
  };
}

function mapAuditRow(row: AuditRow): EnquiryAuditEntry {
  return {
    id: row.id,
    enquiryId: row.enquiry_id,
    action: row.action,
    detail: row.detail,
    actor: row.actor,
    createdAt: row.created_at,
  };
}

export function generateEnquiryReference(now: Date = new Date()): string {
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AQG-${datePart}-${randomPart}`;
}

export function computePayloadHash(input: NormalizedEnquiryInput): string {
  const canonical = [
    input.email.toLowerCase(),
    input.company.toLowerCase(),
    input.enquiryType,
    input.message,
    input.technicalContext ?? '',
  ].join('|');
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export function openDatabase(dbPath: string): Database.Database {
  if (dbPath !== ':memory:') {
    const parentDir = path.dirname(dbPath);
    fs.mkdirSync(parentDir, { recursive: true });
  }

  const db = new Database(dbPath);
  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = NORMAL');
  }
  db.pragma('busy_timeout = 5000');
  db.pragma('foreign_keys = ON');

  runMigrations(db);
  return db;
}

function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const hasMigration = db.prepare('SELECT 1 FROM schema_migrations WHERE version = ?');

  if (!hasMigration.get('001_initial_enquiries')) {
    const migrate001 = db.transaction(() => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS enquiries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          reference TEXT NOT NULL UNIQUE,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL,
          company TEXT NOT NULL,
          role TEXT,
          enquiry_type TEXT NOT NULL,
          region TEXT,
          message TEXT NOT NULL,
          payload_hash TEXT NOT NULL,
          email_delivery_status TEXT NOT NULL DEFAULT 'pending',
          attempt_count INTEGER NOT NULL DEFAULT 0,
          last_delivery_error_category TEXT,
          last_delivery_attempt_at TEXT,
          next_retry_at TEXT,
          processing_status TEXT NOT NULL DEFAULT 'accepted',
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_enquiries_created_at
          ON enquiries (created_at);

        CREATE INDEX IF NOT EXISTS idx_enquiries_payload_hash_created
          ON enquiries (payload_hash, created_at);

        CREATE INDEX IF NOT EXISTS idx_enquiries_retry_queue
          ON enquiries (email_delivery_status, next_retry_at);
      `);

      db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
        '001_initial_enquiries',
        new Date().toISOString()
      );
    });

    migrate001();
  }

  if (!hasMigration.get('002_advisory_workflow_and_admin')) {
    const migrate002 = db.transaction(() => {
      const columns = db.prepare('PRAGMA table_info(enquiries)').all() as Array<{ name: string }>;
      const colNames = new Set(columns.map((c) => c.name));

      if (!colNames.has('technical_context')) {
        db.exec('ALTER TABLE enquiries ADD COLUMN technical_context TEXT');
      }
      if (!colNames.has('advisory_notes')) {
        db.exec('ALTER TABLE enquiries ADD COLUMN advisory_notes TEXT');
      }
      if (!colNames.has('updated_at')) {
        db.exec('ALTER TABLE enquiries ADD COLUMN updated_at TEXT');
      }

      db.exec(`
        CREATE TABLE IF NOT EXISTS admin_credentials (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS enquiry_audit_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          enquiry_id INTEGER NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
          action TEXT NOT NULL,
          detail TEXT,
          actor TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_enquiry_audit_enquiry_id
          ON enquiry_audit_log (enquiry_id, created_at);

        CREATE INDEX IF NOT EXISTS idx_enquiries_status
          ON enquiries (processing_status);
      `);

      db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
        '002_advisory_workflow_and_admin',
        new Date().toISOString()
      );
    });

    migrate002();
  }
}

export interface EnquiryStore {
  insertOrGetRecentDuplicate(
    input: NormalizedEnquiryInput,
    dedupeWindowMs?: number
  ): { enquiry: EnquiryRecord; deduplicated: boolean };
  markDeliverySent(id: number, attemptCount: number, attemptedAt: string): void;
  markDeliveryFailed(
    id: number,
    attemptCount: number,
    errorCategory: string,
    attemptedAt: string,
    nextRetryAt: string | null,
    processingStatus: ProcessingStatus
  ): void;
  markDeliveryUnconfigured(id: number): void;
  claimForRetry(id: number, nowIso: string, maxAttempts: number): boolean;
  findDueRetries(nowIso: string, maxAttempts: number, limit?: number): EnquiryRecord[];
  getByReference(reference: string): EnquiryRecord | null;
  listEnquiries(filter?: EnquiryListFilter): {
    items: EnquiryRecord[];
    total: number;
    summary: EnquirySummaryStats;
  };
  updateAdvisoryWorkflow(
    reference: string,
    updates: { processingStatus?: ProcessingStatus; advisoryNotes?: string | null; actor: string }
  ): EnquiryRecord | null;
  getAuditTrail(reference: string): EnquiryAuditEntry[];
  getAdminCredentialHash(): string | null;
  claimAdminCredentialHash(passwordHash: string): boolean;
  ping(): boolean;
  close(): void;
}

export function createEnquiryStore(db: Database.Database): EnquiryStore {
  const findRecentDuplicateStmt = db.prepare<[string, string], EnquiryRow>(`
    SELECT *
    FROM enquiries
    WHERE payload_hash = ?
      AND created_at >= ?
    ORDER BY id DESC
    LIMIT 1
  `);

  const insertStmt = db.prepare(`
    INSERT INTO enquiries (
      reference,
      full_name,
      email,
      company,
      role,
      enquiry_type,
      region,
      message,
      technical_context,
      payload_hash,
      email_delivery_status,
      attempt_count,
      processing_status,
      created_at,
      updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, 'accepted', ?, ?)
  `);

  const insertAuditStmt = db.prepare(`
    INSERT INTO enquiry_audit_log (enquiry_id, action, detail, actor, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const getByIdStmt = db.prepare<[number], EnquiryRow>('SELECT * FROM enquiries WHERE id = ?');
  const getByRefStmt = db.prepare<[string], EnquiryRow>('SELECT * FROM enquiries WHERE reference = ?');

  const markSentStmt = db.prepare(`
    UPDATE enquiries
    SET email_delivery_status = 'sent',
        attempt_count = ?,
        last_delivery_attempt_at = ?,
        last_delivery_error_category = NULL,
        next_retry_at = NULL,
        processing_status = CASE
          WHEN processing_status IN ('accepted', 'retry_scheduled', 'requires_manual_followup')
          THEN 'notified'
          ELSE processing_status
        END,
        updated_at = ?
    WHERE id = ?
  `);

  const markFailedStmt = db.prepare(`
    UPDATE enquiries
    SET email_delivery_status = 'failed',
        attempt_count = ?,
        last_delivery_error_category = ?,
        last_delivery_attempt_at = ?,
        next_retry_at = ?,
        processing_status = ?,
        updated_at = ?
    WHERE id = ?
  `);

  const markUnconfiguredStmt = db.prepare(`
    UPDATE enquiries
    SET email_delivery_status = 'unconfigured',
        processing_status = 'accepted',
        updated_at = ?
    WHERE id = ?
  `);

  const claimRetryStmt = db.prepare(`
    UPDATE enquiries
    SET email_delivery_status = 'pending',
        updated_at = ?
    WHERE id = ?
      AND email_delivery_status = 'failed'
      AND attempt_count < ?
      AND (next_retry_at IS NULL OR next_retry_at <= ?)
  `);

  const findDueRetriesStmt = db.prepare<[number, string, number], EnquiryRow>(`
    SELECT *
    FROM enquiries
    WHERE email_delivery_status = 'failed'
      AND attempt_count < ?
      AND (next_retry_at IS NULL OR next_retry_at <= ?)
    ORDER BY id ASC
    LIMIT ?
  `);

  const summaryStmt = db.prepare<[], {
    total: number;
    notified: number;
    in_review: number;
    qualified: number;
    retry_scheduled: number;
    requires_followup: number;
    unconfigured: number;
  }>(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN processing_status = 'notified' THEN 1 ELSE 0 END), 0) AS notified,
      COALESCE(SUM(CASE WHEN processing_status = 'in_review' THEN 1 ELSE 0 END), 0) AS in_review,
      COALESCE(SUM(CASE WHEN processing_status = 'qualified' THEN 1 ELSE 0 END), 0) AS qualified,
      COALESCE(SUM(CASE WHEN processing_status = 'retry_scheduled' THEN 1 ELSE 0 END), 0) AS retry_scheduled,
      COALESCE(SUM(CASE WHEN processing_status = 'requires_manual_followup' THEN 1 ELSE 0 END), 0) AS requires_followup,
      COALESCE(SUM(CASE WHEN email_delivery_status = 'unconfigured' THEN 1 ELSE 0 END), 0) AS unconfigured
    FROM enquiries
  `);

  const getAuditByEnquiryIdStmt = db.prepare<[number], AuditRow>(`
    SELECT * FROM enquiry_audit_log WHERE enquiry_id = ? ORDER BY id DESC LIMIT 50
  `);

  const getAdminCredStmt = db.prepare<[], { password_hash: string }>(
    'SELECT password_hash FROM admin_credentials WHERE id = 1'
  );

  const insertAdminCredIfEmptyStmt = db.prepare(`
    INSERT OR IGNORE INTO admin_credentials (id, password_hash, created_at, updated_at)
    VALUES (1, ?, ?, ?)
  `);

  const insertOrGetTx = db.transaction(
    (input: NormalizedEnquiryInput, dedupeWindowMs: number): { enquiry: EnquiryRecord; deduplicated: boolean } => {
      const now = new Date();
      const createdAt = now.toISOString();
      const cutoffIso = new Date(now.getTime() - dedupeWindowMs).toISOString();
      const payloadHash = computePayloadHash(input);

      const existing = findRecentDuplicateStmt.get(payloadHash, cutoffIso);
      if (existing) {
        return { enquiry: mapRow(existing), deduplicated: true };
      }

      const reference = generateEnquiryReference(now);
      const info = insertStmt.run(
        reference,
        input.fullName,
        input.email,
        input.company,
        input.role,
        input.enquiryType,
        input.region,
        input.message,
        input.technicalContext,
        payloadHash,
        createdAt,
        createdAt
      );

      const insertedId = Number(info.lastInsertRowid);
      insertAuditStmt.run(insertedId, 'created', `Enquiry submitted (${input.enquiryType})`, 'public-form', createdAt);

      const created = getByIdStmt.get(insertedId);
      if (!created) {
        throw new Error('Failed to load inserted enquiry record.');
      }

      return { enquiry: mapRow(created), deduplicated: false };
    }
  );

  const updateWorkflowTx = db.transaction(
    (
      reference: string,
      updates: { processingStatus?: ProcessingStatus; advisoryNotes?: string | null; actor: string }
    ): EnquiryRecord | null => {
      const existing = getByRefStmt.get(reference);
      if (!existing) return null;

      const nowIso = new Date().toISOString();
      const nextStatus = updates.processingStatus ?? existing.processing_status;
      const nextNotes = updates.advisoryNotes !== undefined ? updates.advisoryNotes : existing.advisory_notes;

      db.prepare(`
        UPDATE enquiries
        SET processing_status = ?,
            advisory_notes = ?,
            updated_at = ?
        WHERE id = ?
      `).run(nextStatus, nextNotes, nowIso, existing.id);

      const detailParts: string[] = [];
      if (updates.processingStatus && updates.processingStatus !== existing.processing_status) {
        detailParts.push(`status: ${existing.processing_status} -> ${updates.processingStatus}`);
      }
      if (updates.advisoryNotes !== undefined && updates.advisoryNotes !== existing.advisory_notes) {
        detailParts.push('advisory notes updated');
      }

      if (detailParts.length > 0) {
        insertAuditStmt.run(existing.id, 'workflow_updated', detailParts.join('; '), updates.actor, nowIso);
      }

      const refreshed = getByIdStmt.get(existing.id);
      return refreshed ? mapRow(refreshed) : null;
    }
  );

  return {
    insertOrGetRecentDuplicate(input, dedupeWindowMs = 10 * 60 * 1000) {
      return insertOrGetTx(input, dedupeWindowMs);
    },
    markDeliverySent(id, attemptCount, attemptedAt) {
      markSentStmt.run(attemptCount, attemptedAt, attemptedAt, id);
      insertAuditStmt.run(id, 'email_sent', `Notification dispatched on attempt ${attemptCount}`, 'mailer', attemptedAt);
    },
    markDeliveryFailed(id, attemptCount, errorCategory, attemptedAt, nextRetryAt, processingStatus) {
      markFailedStmt.run(attemptCount, errorCategory, attemptedAt, nextRetryAt, processingStatus, attemptedAt, id);
      insertAuditStmt.run(
        id,
        'email_failed',
        `Attempt ${attemptCount} failed (${errorCategory}) -> ${processingStatus}`,
        'mailer',
        attemptedAt
      );
    },
    markDeliveryUnconfigured(id) {
      const nowIso = new Date().toISOString();
      markUnconfiguredStmt.run(nowIso, id);
    },
    claimForRetry(id, nowIso, maxAttempts) {
      const res = claimRetryStmt.run(nowIso, id, maxAttempts, nowIso);
      return res.changes === 1;
    },
    findDueRetries(nowIso, maxAttempts, limit = 20) {
      return findDueRetriesStmt.all(maxAttempts, nowIso, limit).map(mapRow);
    },
    getByReference(reference) {
      const row = getByRefStmt.get(reference);
      return row ? mapRow(row) : null;
    },
    listEnquiries(filter = {}) {
      const conditions: string[] = [];
      const params: Array<string | number> = [];

      if (filter.status && filter.status !== 'all') {
        conditions.push('processing_status = ?');
        params.push(filter.status);
      }
      if (filter.enquiryType && filter.enquiryType !== 'all') {
        conditions.push('enquiry_type = ?');
        params.push(filter.enquiryType);
      }
      if (filter.region && filter.region !== 'all') {
        conditions.push('region = ?');
        params.push(filter.region);
      }
      if (filter.search && filter.search.trim()) {
        const pattern = `%${filter.search.trim().toLowerCase()}%`;
        conditions.push(
          '(LOWER(reference) LIKE ? OR LOWER(company) LIKE ? OR LOWER(full_name) LIKE ? OR LOWER(email) LIKE ?)'
        );
        params.push(pattern, pattern, pattern, pattern);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);
      const offset = Math.max(filter.offset ?? 0, 0);

      const countRow = db
        .prepare(`SELECT COUNT(*) AS count FROM enquiries ${whereClause}`)
        .get(...params) as { count: number };

      const rows = db
        .prepare(`SELECT * FROM enquiries ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`)
        .all(...params, limit, offset) as EnquiryRow[];

      const statsRow = summaryStmt.get()!;

      return {
        items: rows.map(mapRow),
        total: countRow.count,
        summary: {
          total: statsRow.total,
          notified: statsRow.notified,
          inReview: statsRow.in_review,
          qualified: statsRow.qualified,
          retryScheduled: statsRow.retry_scheduled,
          requiresFollowup: statsRow.requires_followup,
          unconfigured: statsRow.unconfigured,
        },
      };
    },
    updateAdvisoryWorkflow(reference, updates) {
      return updateWorkflowTx(reference, updates);
    },
    getAuditTrail(reference) {
      const record = getByRefStmt.get(reference);
      if (!record) return [];
      return getAuditByEnquiryIdStmt.all(record.id).map(mapAuditRow);
    },
    getAdminCredentialHash() {
      const row = getAdminCredStmt.get();
      return row ? row.password_hash : null;
    },
    claimAdminCredentialHash(passwordHash) {
      const nowIso = new Date().toISOString();
      const res = insertAdminCredIfEmptyStmt.run(passwordHash, nowIso, nowIso);
      return res.changes === 1;
    },
    ping() {
      const row = db.prepare('SELECT 1 AS ok').get() as { ok: number } | undefined;
      return row?.ok === 1;
    },
    close() {
      try {
        db.pragma('wal_checkpoint(TRUNCATE)');
      } catch {
        // Ignore checkpoint error on :memory: or closing db
      }
      db.close();
    },
  };
}
