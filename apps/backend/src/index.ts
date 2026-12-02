import cron from 'node-cron';
import { loadConfig } from './config.js';
import { StudioRepository } from './db/repository.js';
import { buildApp } from './app.js';
import { runScheduledAudit } from './workers/auditWorker.js';

async function main() {
  const config = loadConfig();
  const repo = new StudioRepository({
    filePath: config.dataFilePath,
    databaseUrl: config.databaseUrl || undefined,
    supabaseUrl: config.supabaseUrl || undefined,
    supabaseServiceRoleKey: config.supabaseServiceRoleKey || undefined,
    defaultEmail: config.alertEmailTo,
    defaultPhone: config.whatsappToPhone
  });

  const { dbMode } = await repo.init();
  const app = buildApp({ config, repo, dbMode });

  // 24/7 Background IMAP buyer message check every 10 minutes
  cron.schedule('*/10 * * * *', async () => {
    await runScheduledAudit({ config, repo, checkImap: true });
  });

  // 24/7 Rank/SEO drop & 7-15 day rotation check every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    await runScheduledAudit({ config, repo, checkImap: false });
  });

  await app.listen({ port: config.port, host: '0.0.0.0' });
  console.log(`Fiverr Pro Studio backend running on port ${config.port} (db: ${dbMode})`);
}

main().catch((err) => {
  console.error('Failed to start Fiverr Pro Studio backend:', err);
  process.exit(1);
});
