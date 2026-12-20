import { NextResponse } from "next/server";
import { notifyOffersViaTelegram } from "@/lib/telegram";
import type { Offer } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      offers?: Offer[];
    };

    const offers = Array.isArray(body.offers) ? body.offers : [];
    if (!offers.length) {
      return NextResponse.json({ sentCount: 0, errors: [] }, { status: 200 });
    }

    const result = await notifyOffersViaTelegram(offers);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "فشل إرسال تنبيه تليجرام.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
