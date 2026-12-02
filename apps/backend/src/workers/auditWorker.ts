import { diagnoseGigRotation } from '@fiverr-pro-studio/seo-engine';
import type { AppConfig } from '../config.js';
import type { StudioRepository } from '../db/repository.js';
import { sendStructuredEmailAlert } from '../services/emailNotifier.js';
import { sendWhatsAppAlert } from '../services/whatsappNotifier.js';
import { checkFiverrInboxViaImap } from '../services/imapFiverrWatcher.js';

export interface AuditRunSummary {
  gigsChecked: number;
  alertsCreated: number;
  inboxEventsFound: number;
  emailSentCount: number;
  whatsappSentCount: number;
}

/**
 * Executes the 24/7 background audit across all active gigs and Fiverr inbox emails,
 * dispatching sectioned Email (Gmail SMTP) and WhatsApp notifications on drops or buyer messages.
 */
export async function runScheduledAudit(params: {
  config: AppConfig;
  repo: StudioRepository;
  checkImap?: boolean;
}): Promise<AuditRunSummary> {
  const { config, repo } = params;
  const state = repo.getState();
  const settings = state.notificationSettings;

  let alertsCreated = 0;
  let emailSentCount = 0;
  let whatsappSentCount = 0;

  for (const gig of state.gigs) {
    if (gig.status === 'archived') continue;

    const latestVer = gig.versions[gig.versions.length - 1];
    const prevVer = gig.versions.length >= 2 ? gig.versions[gig.versions.length - 2] : undefined;

    // 1. Check SEO score drop across versions
    if (latestVer && prevVer && prevVer.audit.score - latestVer.audit.score >= settings.seoDropThreshold) {
      const msg = `Gig "${latestVer.title}" SEO score dropped from ${prevVer.audit.score} to ${latestVer.audit.score}.`;
      const alert = await repo.addAlert({
        gigId: gig.id,
        alertType: 'rank_or_seo_drop',
        title: `SEO Score Drop: ${gig.subSkillName}`,
        message: msg,
        deliveryChannel: settings.whatsappEnabled ? 'email_and_whatsapp' : 'email',
        deliveryStatus: 'pending'
      });
      alertsCreated++;

      if (settings.emailEnabled) {
        const res = await sendStructuredEmailAlert({
          config,
          to: settings.alertEmail,
          subject: `SEO Drop Alert — ${gig.subSkillName}`,
          summaryLine: msg,
          sections: [
            { heading: 'Gig Title', body: latestVer.title },
            { heading: '5 Search Tags', body: latestVer.tags.join(', ') },
            { heading: 'Failed Checks', body: latestVer.audit.checks.filter((c) => c.severity !== 'pass').map((c) => `- ${c.label}: ${c.message}`).join('\n') || 'None' }
          ]
        });
        if (res.sent) emailSentCount++;
        alert.deliveryStatus = res.sent ? 'sent' : 'failed';
      }

      if (settings.whatsappEnabled) {
        const waRes = await sendWhatsAppAlert({
          config,
          toPhone: settings.whatsappPhone,
          provider: settings.whatsappProvider,
          headline: `SEO Drop (${gig.subSkillName})`,
          body: `${msg}\n\nTitle: ${latestVer.title}`
        });
        if (waRes.sent) whatsappSentCount++;
      }
    }

    // 2. Check Analytics 7–15 day rotation & CTR drops
    if (gig.analytics.length > 0) {
      const diagnosis = diagnoseGigRotation({
        publishedAt: gig.publishedAt,
        snapshots: gig.analytics
      });
      gig.lastDiagnosis = diagnosis;

      if (diagnosis.signal !== 'OK') {
        const alert = await repo.addAlert({
          gigId: gig.id,
          alertType:
            diagnosis.signal === 'DEAD_GIG_ARCHIVE_AND_REBUILD'
              ? '10_15_day_rebuild'
              : diagnosis.signal === 'WEAK_THUMBNAIL_OR_TITLE'
                ? 'ctr_warning'
                : '7_day_pivot',
          title: `${diagnosis.signal}: ${gig.subSkillName}`,
          message: diagnosis.recommendedAction,
          deliveryChannel: settings.whatsappEnabled ? 'email_and_whatsapp' : 'email',
          deliveryStatus: 'pending'
        });
        alertsCreated++;

        if (settings.emailEnabled) {
          const res = await sendStructuredEmailAlert({
            config,
            to: settings.alertEmail,
            subject: `${diagnosis.signal} — ${gig.subSkillName}`,
            summaryLine: diagnosis.recommendedAction,
            sections: [
              { heading: 'Current Metrics', body: `Days Active: ${diagnosis.daysSincePublish}\nImpressions: ${diagnosis.latestImpressions}\nClicks: ${diagnosis.latestClicks}\nCTR: ${diagnosis.latestCtrPct}%\nOrders: ${diagnosis.totalOrders}` },
              { heading: 'Current Title', body: latestVer?.title ?? 'N/A' }
            ]
          });
          if (res.sent) emailSentCount++;
          alert.deliveryStatus = res.sent ? 'sent' : 'failed';
        }

        if (settings.whatsappEnabled) {
          const waRes = await sendWhatsAppAlert({
            config,
            toPhone: settings.whatsappPhone,
            provider: settings.whatsappProvider,
            headline: `${diagnosis.signal} (${gig.subSkillName})`,
            body: `Impressions: ${diagnosis.latestImpressions} | CTR: ${diagnosis.latestCtrPct}%\nAction: ${diagnosis.recommendedAction}`
          });
          if (waRes.sent) whatsappSentCount++;
        }
      }
    }
  }

  // 3. Optional 24/7 Gmail IMAP check for Fiverr Buyer Messages / Orders
  let inboxEventsFound = 0;
  if (params.checkImap) {
    const imapRes = await checkFiverrInboxViaImap(config);
    if (imapRes.checked) {
      for (const ev of imapRes.events) {
        const alreadyLogged = state.inboxEvents.some(
          (old) => old.subject === ev.subject && old.receivedAt === ev.receivedAt
        );
        if (alreadyLogged) continue;

        inboxEventsFound++;
        await repo.addInboxEvent({
          ...ev,
          notifiedVia: settings.whatsappEnabled ? 'email_and_whatsapp' : 'email'
        });

        await repo.addAlert({
          alertType: 'new_buyer_message',
          title: `Fiverr ${ev.eventType}: ${ev.buyerUsername}`,
          message: ev.snippet,
          deliveryChannel: settings.whatsappEnabled ? 'email_and_whatsapp' : 'email',
          deliveryStatus: 'sent'
        });
        alertsCreated++;

        if (settings.whatsappEnabled) {
          const waRes = await sendWhatsAppAlert({
            config,
            toPhone: settings.whatsappPhone,
            provider: settings.whatsappProvider,
            headline: `New Fiverr ${ev.eventType} from ${ev.buyerUsername}`,
            body: `${ev.subject}\n\n${ev.snippet}`
          });
          if (waRes.sent) whatsappSentCount++;
        }
      }
    }
  }

  return {
    gigsChecked: state.gigs.length,
    alertsCreated,
    inboxEventsFound,
    emailSentCount,
    whatsappSentCount
  };
}
