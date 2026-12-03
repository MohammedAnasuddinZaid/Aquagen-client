import 'dotenv/config';
import { isSmtpConfigured, loadConfig } from '../config.ts';
import { createEnquiryStore, openDatabase } from '../db.ts';
import { createEmailService, createNodemailerTransport } from '../emailService.ts';
import { processPendingEmailRetries } from '../retryWorker.ts';

async function main() {
  const config = loadConfig();
  if (!isSmtpConfigured(config.smtp)) {
    console.error('SMTP transport is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and CONTACT_FROM_EMAIL.');
    process.exit(1);
  }

  const db = openDatabase(config.databasePath);
  const store = createEnquiryStore(db);
  const transport = createNodemailerTransport(config.smtp);
  const emailService = createEmailService({ smtpConfig: config.smtp, transport });

  try {
    const result = await processPendingEmailRetries({
      store,
      emailService,
      maxAttempts: config.emailRetryMaxAttempts,
      limit: 100,
    });
    console.info('Retry batch complete:', result);
  } finally {
    store.close();
  }
}

main().catch((err) => {
  console.error('Email retry recovery script failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
