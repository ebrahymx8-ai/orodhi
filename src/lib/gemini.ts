import { GoogleGenAI } from "@google/genai";
import { sanitizeLinks, sanitizeUrl } from "@/lib/firestore-service";
import type {
  DiscoveredOffer,
  FindRestaurantResult,
  GroundingSource,
  Restaurant,
} from "@/types";

const DEFAULT_MODEL = "gemini-2.5-flash";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "مفتاح GEMINI_API_KEY غير موجود في متغيرات البيئة (.env.local)."
    );
  }
  return new GoogleGenAI({ apiKey });
}

function getModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  if (!rawText) return null;

  const trimmed = rawText.trim();
  // Try stripping ```json ... ``` blocks first
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  const jsonSlice = candidate.slice(firstBrace, lastBrace + 1);
  try {
    const parsed = JSON.parse(jsonSlice);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

interface RawGroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

function extractGroundingSources(response: unknown): GroundingSource[] {
  const res = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: RawGroundingChunk[];
      };
    }>;
  };
  const chunks = res?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const chunk of chunks) {
    const url = sanitizeUrl(chunk.web?.uri);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    sources.push({
      title: chunk.web?.title?.trim() || url,
      url,
    });
  }
  return sources;
}

function normalizeOffers(
  rawOffers: unknown,
  fallbackUrl: string
): DiscoveredOffer[] {
  if (!Array.isArray(rawOffers)) return [];
  const result: DiscoveredOffer[] = [];
  const seenTitles = new Set<string>();

  for (const item of rawOffers) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const title = String(obj.title ?? "").trim();
    const details = String(obj.details ?? "").trim();
    const sourceUrl = sanitizeUrl(String(obj.sourceUrl ?? obj.source ?? obj.url ?? "")) || fallbackUrl;
    const expiresAt = String(obj.expiresAt ?? obj.expiry ?? "").trim();

    if (!title) continue;
    const lowerKey = title.toLowerCase();
    if (seenTitles.has(lowerKey)) continue;
    seenTitles.add(lowerKey);

    result.push({
      title,
      details: details || "تفاصيل العرض متوفرة عبر المصدر الرسمي.",
      sourceUrl,
      expiresAt: expiresAt || undefined,
    });
  }

  return result;
}

export async function findRestaurantWithAI(
  name: string,
  city = "مكة"
): Promise<FindRestaurantResult> {
  const ai = getGeminiClient();
  const cleanName = name.trim();
  const cleanCity = city.trim() || "مكة";
  const today = new Date().toISOString().slice(0, 10);

  const prompt = `
أنت مساعد بحث ذكي متخصص في المطاعم والعروض في السعودية والوطن العربي.
تاريخ اليوم: ${today}

المطلوب البحث عبر بحث جوجل (Google Search) عن المطعم التالي:
- اسم المطعم: ${cleanName}
- المدينة: ${cleanCity}

ابحث بدقة عن:
1. الروابط الرسمية للمطعم فقط إن وجدت (الموقع الإلكتروني الرسمي، حساب إنستغرام، حساب إكس/تويتر، حساب تيك توك). لا تخترع أي رابط غير مؤكد؛ اتركه سلسلة نصية فارغة "" إذا لم تجده.
2. أي عروض أو خصومات أو وجبات ترويجية حالية أو حديثة للمطعم (سواء في الموقع الرسمي أو تطبيقات التوصيل أو حساباته الرسمية أو مواقع العروض). إذا لم تجد عروضاً حالية مؤكدة فأرجع مصفوفة فارغة [].

أرجع النتيجة بصيغة JSON صالحة تماماً بدون أي نص إضافي خارج كائن الـ JSON، وبهذا الهيكل الدقيق:
{
  "links": {
    "website": "",
    "instagram": "",
    "x": "",
    "tiktok": ""
  },
  "latestOffers": [
    {
      "title": "عنوان مختصر وواضح للعرض بالعربية",
      "details": "تفاصيل العرض والسعر أو نسبة الخصم وشروطه إن وجدت",
      "sourceUrl": "رابط المصدر المباشر للعرض",
      "expiresAt": "تاريخ الانتهاء إن وجد وإلا سلسلة فارغة"
    }
  ],
  "note": "ملاحظة موجزة بالعربية إذا لزم الأمر أو سلسلة فارغة"
}
`.trim();

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.2,
    },
  });

  const groundingSources = extractGroundingSources(response);
  const rawText = response.text ?? "";
  const parsed = extractJsonObject(rawText);

  const fallbackSourceUrl = groundingSources[0]?.url ?? "";

  if (!parsed) {
    return {
      links: { website: "", instagram: "", x: "", tiktok: "" },
      latestOffers: [],
      groundingSources,
      note: "لم نتمكن من استخراج بيانات منظمة بالكامل، يمكنك تعديل الروابط يدوياً أدناه.",
    };
  }

  const rawLinks = (parsed.links as Record<string, unknown>) ?? {};
  const links = sanitizeLinks({
    website: String(rawLinks.website ?? ""),
    instagram: String(rawLinks.instagram ?? ""),
    x: String(rawLinks.x ?? rawLinks.twitter ?? ""),
    tiktok: String(rawLinks.tiktok ?? ""),
  });

  const latestOffers = normalizeOffers(
    parsed.latestOffers,
    links.website || links.instagram || links.x || fallbackSourceUrl
  );

  return {
    links,
    latestOffers,
    groundingSources,
    note: parsed.note ? String(parsed.note).trim() : undefined,
  };
}

export async function checkRestaurantOffersWithAI(
  restaurant: Restaurant
): Promise<{
  offers: DiscoveredOffer[];
  groundingSources: GroundingSource[];
}> {
  const ai = getGeminiClient();
  const today = new Date().toISOString().slice(0, 10);

  const knownLinks = [
    restaurant.links.website && `الموقع: ${restaurant.links.website}`,
    restaurant.links.instagram && `إنستغرام: ${restaurant.links.instagram}`,
    restaurant.links.x && `إكس: ${restaurant.links.x}`,
    restaurant.links.tiktok && `تيك توك: ${restaurant.links.tiktok}`,
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = `
أنت مساعد ذكي لمراقبة عروض المطاعم وتنبيه المستخدم بالعروض الجديدة والحالية فقط.
تاريخ اليوم: ${today}

تفقد عبر بحث جوجل (Google Search) أحدث العروض والخصومات الفعّالة حالياً للمطعم التالي:
- اسم المطعم: ${restaurant.name}
- المدينة: ${restaurant.city}
- التصنيف: ${restaurant.category}
${knownLinks ? `- الروابط الرسمية المعروفة:\n${knownLinks}` : ""}

القواعد:
- أرجع فقط العروض الحقيقية الحالية أو الحديثة ذات الصلة بهذا المطعم.
- لا تخترع عروضاً غير موجودة. إذا لم تجد عروضاً حالية فأرجع مصفوفة فارغة [].
- أرجع JSON صالحاً تماماً بهذا الهيكل فقط بدون أي نص خارج الـ JSON:
{
  "latestOffers": [
    {
      "title": "عنوان واضح ومختصر للعرض بالعربية",
      "details": "تفاصيل العرض والسعر أو نسبة الخصم وشروط الاستفادة",
      "sourceUrl": "رابط المصدر المباشر للعرض",
      "expiresAt": "تاريخ الانتهاء إن توفر وإلا سلسلة فارغة"
    }
  ]
}
`.trim();

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.2,
    },
  });

  const groundingSources = extractGroundingSources(response);
  const parsed = extractJsonObject(response.text ?? "");
  const fallbackUrl =
    restaurant.links.website ||
    restaurant.links.instagram ||
    restaurant.links.x ||
    groundingSources[0]?.url ||
    "";

  const offers = parsed
    ? normalizeOffers(parsed.latestOffers ?? parsed.offers, fallbackUrl)
    : [];

  return { offers, groundingSources };
}
