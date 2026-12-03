import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root monorepo .env safely
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export interface AppConfig {
  port: number;
  nodeEnv: string;
  appBaseUrl: string;
  cronSecret: string;
  databaseUrl: string;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  geminiApiKey: string;
  geminiModel: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  imapHost: string;
  imapPort: number;
  alertEmailTo: string;
  whatsappProvider: 'meta_cloud_api' | 'callmebot' | 'twilio' | 'webhook';
  whatsappToPhone: string;
  whatsappCloudToken: string;
  whatsappPhoneNumberId: string;
  whatsappWebhookUrl: string;
  apifyApiToken: string;
  apifyDefaultActor: string;
  dataFilePath: string;
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    nodeEnv: process.env.NODE_ENV ?? 'development',
    appBaseUrl: process.env.APP_BASE_URL ?? 'http://localhost:5173',
    cronSecret: process.env.CRON_SECRET ?? '',
    databaseUrl: process.env.DATABASE_URL ?? '',
    supabaseUrl: (process.env.SUPABASE_URL ?? '').replace(/\/+$/, ''),
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
    geminiApiKey: process.env.GEMINI_API_KEY ?? '',
    geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
    smtpHost: process.env.SMTP_HOST ?? 'smtp.gmail.com',
    smtpPort: Number(process.env.SMTP_PORT ?? 465),
    smtpUser: process.env.SMTP_USER ?? '',
    smtpPass: (process.env.SMTP_PASS ?? '').replace(/\s+/g, ''),
    imapHost: process.env.IMAP_HOST ?? 'imap.gmail.com',
    imapPort: Number(process.env.IMAP_PORT ?? 993),
    alertEmailTo: process.env.ALERT_EMAIL_TO ?? process.env.SMTP_USER ?? '',
    whatsappProvider: (process.env.WHATSAPP_PROVIDER as AppConfig['whatsappProvider']) ?? 'meta_cloud_api',
    whatsappToPhone: process.env.WHATSAPP_TO_PHONE ?? '',
    whatsappCloudToken: process.env.WHATSAPP_CLOUD_TOKEN ?? '',
    whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? '',
    whatsappWebhookUrl: process.env.WHATSAPP_WEBHOOK_URL ?? '',
    apifyApiToken: process.env.APIFY_API_TOKEN ?? '',
    apifyDefaultActor: process.env.APIFY_ACTOR_ID ?? 'automation-lab/fiverr-scraper',
    dataFilePath: path.resolve(__dirname, '../data/studio-db.json')
  };
}
