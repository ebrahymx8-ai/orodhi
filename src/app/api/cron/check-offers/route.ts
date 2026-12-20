import { NextResponse } from "next/server";
import { isFirebaseConfigured } from "@/lib/firebase";
import { runOfferCheck } from "@/lib/offer-checker";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorizedCronRequest(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return true;

  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${cronSecret}`;
}

async function handleCron(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "غير مصرح بتشغيل مهمة الفحص التلقائي." },
      { status: 401 }
    );
  }

  if (!isFirebaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "إعدادات Firebase Firestore غير مكتملة." },
      { status: 503 }
    );
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { ok: false, error: "مفتاح GEMINI_API_KEY غير مضاف." },
      { status: 503 }
    );
  }

  try {
    const summary = await runOfferCheck();
    return NextResponse.json({ ok: true, ...summary }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "فشل تشغيل مهمة الفحص التلقائي.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return handleCron(request);
}

export async function POST(request: Request) {
  return handleCron(request);
}
