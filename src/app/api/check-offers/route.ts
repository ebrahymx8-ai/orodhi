import { NextResponse } from "next/server";
import { isFirebaseConfigured } from "@/lib/firebase";
import { runOfferCheck } from "@/lib/offer-checker";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    if (!isFirebaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "إعدادات Firebase Firestore غير مكتملة. يرجى التحقق من ملف .env.local.",
        },
        { status: 503 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error: "مفتاح GEMINI_API_KEY غير مضاف في ملف .env.local.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      restaurantId?: unknown;
    };

    const restaurantId =
      typeof body.restaurantId === "string" && body.restaurantId.trim()
        ? body.restaurantId.trim()
        : undefined;

    const summary = await runOfferCheck({ restaurantId });
    return NextResponse.json(summary, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "حدث خطأ أثناء فحص العروض الجديدة.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
