import type { EnquiryStore } from './db.ts';
import type { EmailService } from './emailService.ts';

export interface RetryBatchResult {
  processed: number;
  sent: number;
  failed: number;
  exhausted: number;
}

const BACKOFF_MS = [60_000, 5 * 60_000, 15 * 60_000];

export function calculateNextRetryIso(attemptCount: number, maxAttempts: number, now: Date): string | null {
  if (attemptCount >= maxAttempts) {
    return null;
  }
  const delayMs = BACKOFF_MS[Math.min(attemptCount - 1, BACKOFF_MS.length - 1)] ?? 15 * 60_000;
  return new Date(now.getTime() + delayMs).toISOString();
}

export async function processPendingEmailRetries(options: {
  store: EnquiryStore;
  emailService: EmailService;
  maxAttempts: number;
  now?: Date;
  limit?: number;
}): Promise<RetryBatchResult> {
  const { store, emailService, maxAttempts, now = new Date(), limit = 20 } = options;

  if (!emailService.isConfigured()) {
    return { processed: 0, sent: 0, failed: 0, exhausted: 0 };
  }

  const nowIso = now.toISOString();
  const candidates = store.findDueRetries(nowIso, maxAttempts, limit);

  let processed = 0;
  let sent = 0;
  let failed = 0;
  let exhausted = 0;

  for (const candidate of candidates) {
    const claimed = store.claimForRetry(candidate.id, nowIso, maxAttempts);
    if (!claimed) {
      continue;
    }

    processed += 1;
    const nextAttemptCount = candidate.attemptCount + 1;
    const attemptIso = new Date().toISOString();

    const result = await emailService.sendEnquiryNotification(candidate);
    if (result.sent) {
      store.markDeliverySent(candidate.id, nextAttemptCount, attemptIso);
      sent += 1;
      console.info(`[email-retry] Delivered notification for enquiry ${candidate.reference} on attempt ${nextAttemptCount}.`);
    } else {
      const isExhausted = nextAttemptCount >= maxAttempts;
      const nextRetryIso = calculateNextRetryIso(nextAttemptCount, maxAttempts, new Date());
      const errorCategory = result.errorCategory ?? 'TRANSPORT_ERROR';
      store.markDeliveryFailed(
        candidate.id,
        nextAttemptCount,
        errorCategory,
        attemptIso,
        nextRetryIso,
        isExhausted ? 'requires_manual_followup' : 'retry_scheduled'
      );
      if (isExhausted) {
        exhausted += 1;
        console.error(
          `[email-retry] Exhausted retries (${nextAttemptCount}/${maxAttempts}) for enquiry ${candidate.reference} (category: ${errorCategory}). Marked for manual follow-up.`
        );
      } else {
        failed += 1;
        console.warn(
          `[email-retry] Retry failed (${nextAttemptCount}/${maxAttempts}) for enquiry ${candidate.reference} (category: ${errorCategory}).`
        );
      }
    }
  }

  return { processed, sent, failed, exhausted };
}
