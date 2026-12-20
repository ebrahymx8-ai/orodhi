import { getTelegramSettings } from "@/lib/firestore-service";
import type { Offer, TelegramSettings } from "@/types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function resolveTelegramConfig(
  override?: Partial<TelegramSettings>
): Promise<TelegramSettings> {
  if (override?.botToken && override?.chatId) {
    return {
      botToken: override.botToken.trim(),
      chatId: override.chatId.trim(),
      enabled: override.enabled ?? true,
    };
  }

  try {
    const stored = await getTelegramSettings();
    if (stored.botToken && stored.chatId) {
      return stored;
    }
  } catch {
    // Fallback to environment variables if Firestore isn't configured
  }

  const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const envChatId = process.env.TELEGRAM_CHAT_ID?.trim() || "";
  return {
    botToken: envToken,
    chatId: envChatId,
    enabled: Boolean(envToken && envChatId),
  };
}

export async function sendTelegramHtmlMessage(
  botToken: string,
  chatId: string,
  htmlText: string
): Promise<{ ok: boolean; error?: string }> {
  const token = botToken.trim();
  const chat = chatId.trim();
  if (!token || !chat) {
    return { ok: false, error: "بيانات تليجرام (Bot Token / Chat ID) غير مكتملة." };
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chat,
          text: htmlText,
          parse_mode: "HTML",
          disable_web_page_preview: false,
        }),
      }
    );

    const data = (await response.json()) as {
      ok?: boolean;
      description?: string;
    };

    if (!response.ok || !data.ok) {
      return {
        ok: false,
        error: data.description || `Telegram HTTP ${response.status}`,
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "فشل الاتصال بخادم تليجرام",
    };
  }
}

export function formatOfferTelegramMessage(offer: Offer): string {
  const lines: string[] = [
    `🔥 <b>عرض جديد في عروضي!</b>`,
    ``,
    `🍽️ <b>المطعم:</b> ${escapeHtml(offer.restaurantName)} (${escapeHtml(offer.restaurantCity)})`,
    `🏷️ <b>التصنيف:</b> ${escapeHtml(offer.restaurantCategory)}`,
    `✨ <b>العرض:</b> ${escapeHtml(offer.title)}`,
  ];

  if (offer.details) {
    lines.push(`📝 <b>التفاصيل:</b> ${escapeHtml(offer.details)}`);
  }

  if (offer.expiresAt) {
    lines.push(`⏰ <b>ينتهي في:</b> ${escapeHtml(offer.expiresAt)}`);
  }

  if (offer.sourceUrl) {
    lines.push(`🔗 <a href="${escapeHtml(offer.sourceUrl)}">عرض المصدر والرابط</a>`);
  }

  return lines.join("\n");
}

export async function notifyOffersViaTelegram(
  offers: Offer[],
  override?: Partial<TelegramSettings>
): Promise<{ sentCount: number; errors: string[] }> {
  if (!offers.length) {
    return { sentCount: 0, errors: [] };
  }

  const config = await resolveTelegramConfig(override);
  if (!config.enabled || !config.botToken || !config.chatId) {
    return { sentCount: 0, errors: [] };
  }

  let sentCount = 0;
  const errors: string[] = [];

  for (const offer of offers) {
    const message = formatOfferTelegramMessage(offer);
    const result = await sendTelegramHtmlMessage(
      config.botToken,
      config.chatId,
      message
    );
    if (result.ok) {
      sentCount += 1;
    } else if (result.error) {
      errors.push(`${offer.restaurantName}: ${result.error}`);
    }
  }

  return { sentCount, errors };
}
