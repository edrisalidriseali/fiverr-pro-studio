import { ImapFlow } from 'imapflow';
import type { AppConfig } from '../config.js';
import type { StoredInboxEvent } from '../db/repository.js';

export interface ParsedFiverrEmail {
  eventType: StoredInboxEvent['eventType'];
  buyerUsername: string;
  subject: string;
  snippet: string;
  receivedAt: string;
}

export function classifyFiverrEmailSubject(subject: string): StoredInboxEvent['eventType'] {
  const lower = subject.toLowerCase();
  if (lower.includes('new message') || lower.includes('sent you a message')) return 'new_message';
  if (lower.includes('new order') || lower.includes('placed an order')) return 'new_order';
  if (lower.includes('revision')) return 'order_revision';
  return 'other';
}

export function extractBuyerFromText(subject: string, bodyText: string): string {
  const match =
    subject.match(/from\s+([a-zA-Z0-9_.-]+)/i) ??
    bodyText.match(/message\s+from\s+([a-zA-Z0-9_.-]+)/i);
  return match?.[1] ?? 'Fiverr Buyer';
}

/**
 * Polls Gmail IMAP for unseen Fiverr notification emails so new buyer messages
 * trigger alerts 24/7 even when the user's browser and screen are closed.
 */
export async function checkFiverrInboxViaImap(config: AppConfig): Promise<{
  checked: boolean;
  events: ParsedFiverrEmail[];
  error?: string;
}> {
  if (!config.smtpUser || !config.smtpPass) {
    return { checked: false, events: [], error: 'Gmail credentials missing for IMAP watcher.' };
  }

  const client = new ImapFlow({
    host: config.imapHost,
    port: config.imapPort,
    secure: true,
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass
    },
    logger: false
  });

  const events: ParsedFiverrEmail[] = [];

  try {
    await client.connect();
    const lock = await client.getMailboxLock('INBOX');
    try {
      const uids = await client.search({ seen: false, from: 'fiverr.com' });
      const recentUids = Array.isArray(uids) ? uids.slice(-10) : [];

      for (const uid of recentUids) {
        const msg = await client.fetchOne(uid, { envelope: true, source: true }, { uid: true });
        if (!msg || typeof msg === 'boolean') continue;
        const subject = msg.envelope?.subject ?? 'Fiverr Notification';
        const rawSource = msg.source?.toString('utf8') ?? '';
        const snippet = rawSource.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);

        events.push({
          eventType: classifyFiverrEmailSubject(subject),
          buyerUsername: extractBuyerFromText(subject, snippet),
          subject,
          snippet,
          receivedAt: (msg.envelope?.date ?? new Date()).toISOString()
        });
      }
    } finally {
      lock.release();
    }
    await client.logout();
    return { checked: true, events };
  } catch (err) {
    return {
      checked: false,
      events,
      error: err instanceof Error ? err.message : String(err)
    };
  }
}
