import { NextResponse } from "next/server";
import {
  resolveTelegramConfig,
  sendTelegramHtmlMessage,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      botToken?: unknown;
      chatId?: unknown;
    };

    const config = await resolveTelegramConfig({
      botToken: typeof body.botToken === "string" ? body.botToken : undefined,
      chatId: typeof body.chatId === "string" ? body.chatId : undefined,
      enabled: true,
    });

    if (!config.botToken || !config.chatId) {
      return NextResponse.json(
        { error: "يرجى إدخال Bot Token و Chat ID قبل إرسال الرسالة التجريبية." },
        { status: 400 }
      );
    }

    const testMessage = [
      `✅ <b>تم ربط تطبيق "عروضي" بنجاح!</b>`,
      ``,
      `ستصلك هنا تنبيهات فورية فور اكتشاف أو إضافة أي عرض جديد لمطاعمك المفضلة 🍔☕🔥`,
    ].join("\n");

    const result = await sendTelegramHtmlMessage(
      config.botToken,
      config.chatId,
      testMessage
    );

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "تعذر إرسال الرسالة التجريبية عبر تليجرام." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "فشل اختبار الاتصال بتليجرام.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
