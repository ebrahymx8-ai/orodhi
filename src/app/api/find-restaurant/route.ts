import { NextResponse } from "next/server";
import { findRestaurantWithAI } from "@/lib/gemini";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      name?: unknown;
      city?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const city =
      typeof body.city === "string" && body.city.trim()
        ? body.city.trim()
        : "مكة";

    if (!name) {
      return NextResponse.json(
        { error: "يرجى إدخال اسم المطعم أولاً." },
        { status: 400 }
      );
    }

    const result = await findRestaurantWithAI(name, city);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "تعذر البحث بالذكاء الاصطناعي حالياً.";
    const status = message.includes("GEMINI_API_KEY") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
