import type { AppConfig } from '../config.js';

/**
 * Dispatches cleanly structured WhatsApp notifications via official Meta WhatsApp Cloud API,
 * CallMeBot (free personal testing), or a custom Webhook URL.
 */
export async function sendWhatsAppAlert(params: {
  config: AppConfig;
  toPhone?: string;
  provider?: AppConfig['whatsappProvider'];
  headline: string;
  body: string;
}): Promise<{ sent: boolean; provider: string; error?: string }> {
  const provider = params.provider ?? params.config.whatsappProvider;
  const toPhone = (params.toPhone || params.config.whatsappToPhone).replace(/[^\d+]/g, '');
  const fullText = `*Fiverr Pro Studio — ${params.headline}*\n\n${params.body}`;

  if (!toPhone && provider !== 'webhook') {
    return { sent: false, provider, error: 'Missing recipient WhatsApp phone number.' };
  }

  try {
    if (provider === 'meta_cloud_api') {
      if (!params.config.whatsappCloudToken || !params.config.whatsappPhoneNumberId) {
        return {
          sent: false,
          provider,
          error: 'Meta WhatsApp Cloud API requires WHATSAPP_CLOUD_TOKEN and WHATSAPP_PHONE_NUMBER_ID.'
        };
      }

      const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(params.config.whatsappPhoneNumberId)}/messages`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.config.whatsappCloudToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: toPhone.replace(/^\+/, ''),
          type: 'text',
          text: { body: fullText }
        })
      });

      if (!res.ok) {
        return { sent: false, provider, error: `Meta API (${res.status}): ${await res.text()}` };
      }
      return { sent: true, provider };
    }

    if (provider === 'webhook' || provider === 'callmebot') {
      if (!params.config.whatsappWebhookUrl) {
        return {
          sent: false,
          provider,
          error: 'Set WHATSAPP_WEBHOOK_URL (or CallMeBot trigger URL) in .env.'
        };
      }

      const targetUrl = params.config.whatsappWebhookUrl
        .replace('{PHONE}', encodeURIComponent(toPhone))
        .replace('{TEXT}', encodeURIComponent(fullText));

      const res = await fetch(targetUrl, {
        method: provider === 'callmebot' ? 'GET' : 'POST',
        headers: provider === 'callmebot' ? undefined : { 'Content-Type': 'application/json' },
        body:
          provider === 'callmebot'
            ? undefined
            : JSON.stringify({ phone: toPhone, headline: params.headline, text: fullText })
      });

      if (!res.ok) {
        return { sent: false, provider, error: `Webhook failed (${res.status})` };
      }
      return { sent: true, provider };
    }

    return { sent: false, provider, error: `Unsupported WhatsApp provider: ${provider}` };
  } catch (err) {
    return { sent: false, provider, error: err instanceof Error ? err.message : String(err) };
  }
}
