import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";
import type {
  DiscoveredOffer,
  Offer,
  Restaurant,
  RestaurantCategory,
  RestaurantLinks,
  TelegramSettings,
} from "@/types";

export const RESTAURANTS_COLLECTION = "restaurants";
export const OFFERS_COLLECTION = "offers";
export const SETTINGS_COLLECTION = "settings";
export const TELEGRAM_DOC_ID = "telegram";

export function normalizeArabicText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, "") // Arabic diacritics
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildOfferDedupeKey(restaurantId: string, title: string): string {
  const normalized = normalizeArabicText(title);
  return `${restaurantId}::${normalized}`;
}

export function sanitizeUrl(url?: string): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProto);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export function sanitizeLinks(links?: Partial<RestaurantLinks>): RestaurantLinks {
  return {
    website: sanitizeUrl(links?.website),
    instagram: sanitizeUrl(links?.instagram),
    x: sanitizeUrl(links?.x),
    tiktok: sanitizeUrl(links?.tiktok),
  };
}

function mapRestaurant(id: string, data: Record<string, unknown>): Restaurant {
  const rawLinks = (data.links as Partial<RestaurantLinks>) ?? {};
  return {
    id,
    name: String(data.name ?? ""),
    city: String(data.city ?? "مكة"),
    category: (data.category as RestaurantCategory) ?? "أخرى",
    links: {
      website: String(rawLinks.website ?? ""),
      instagram: String(rawLinks.instagram ?? ""),
      x: String(rawLinks.x ?? ""),
      tiktok: String(rawLinks.tiktok ?? ""),
    },
    alertsEnabled: Boolean(data.alertsEnabled),
    createdAt: String(data.createdAt ?? new Date().toISOString()),
    updatedAt: String(data.updatedAt ?? new Date().toISOString()),
    lastCheckedAt: data.lastCheckedAt ? String(data.lastCheckedAt) : undefined,
  };
}

function mapOffer(id: string, data: Record<string, unknown>): Offer {
  return {
    id,
    restaurantId: String(data.restaurantId ?? ""),
    restaurantName: String(data.restaurantName ?? ""),
    restaurantCity: String(data.restaurantCity ?? "مكة"),
    restaurantCategory: (data.restaurantCategory as RestaurantCategory) ?? "أخرى",
    title: String(data.title ?? ""),
    details: String(data.details ?? ""),
    expiresAt: String(data.expiresAt ?? ""),
    sourceUrl: String(data.sourceUrl ?? ""),
    sourceType: data.sourceType === "manual" ? "manual" : "ai",
    isNew: data.isNew !== false,
    dedupeKey: String(data.dedupeKey ?? ""),
    createdAt: String(data.createdAt ?? new Date().toISOString()),
  };
}

export async function getRestaurants(): Promise<Restaurant[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getDb();
  const snapshot = await getDocs(collection(db, RESTAURANTS_COLLECTION));
  const list = snapshot.docs.map((d) =>
    mapRestaurant(d.id, d.data() as Record<string, unknown>)
  );
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getRestaurantById(id: string): Promise<Restaurant | null> {
  if (!isFirebaseConfigured()) return null;
  const db = getDb();
  const snap = await getDoc(doc(db, RESTAURANTS_COLLECTION, id));
  if (!snap.exists()) return null;
  return mapRestaurant(snap.id, snap.data() as Record<string, unknown>);
}

export async function getAlertsEnabledRestaurants(): Promise<Restaurant[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getDb();
  const q = query(
    collection(db, RESTAURANTS_COLLECTION),
    where("alertsEnabled", "==", true)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) =>
    mapRestaurant(d.id, d.data() as Record<string, unknown>)
  );
}

export async function createRestaurant(input: {
  name: string;
  city: string;
  category: RestaurantCategory;
  links: Partial<RestaurantLinks>;
  alertsEnabled: boolean;
}): Promise<Restaurant> {
  const db = getDb();
  const now = new Date().toISOString();
  const payload = {
    name: input.name.trim(),
    city: input.city.trim() || "مكة",
    category: input.category,
    links: sanitizeLinks(input.links),
    alertsEnabled: input.alertsEnabled,
    createdAt: now,
    updatedAt: now,
  };
  const ref = await addDoc(collection(db, RESTAURANTS_COLLECTION), payload);
  return { id: ref.id, ...payload };
}

export async function updateRestaurant(
  id: string,
  patch: Partial<
    Pick<
      Restaurant,
      "name" | "city" | "category" | "links" | "alertsEnabled" | "lastCheckedAt"
    >
  >
): Promise<void> {
  const db = getDb();
  const updates: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };
  if (patch.name !== undefined) updates.name = patch.name.trim();
  if (patch.city !== undefined) updates.city = patch.city.trim() || "مكة";
  if (patch.category !== undefined) updates.category = patch.category;
  if (patch.links !== undefined) updates.links = sanitizeLinks(patch.links);
  if (patch.alertsEnabled !== undefined) updates.alertsEnabled = patch.alertsEnabled;
  if (patch.lastCheckedAt !== undefined) updates.lastCheckedAt = patch.lastCheckedAt;

  await updateDoc(doc(db, RESTAURANTS_COLLECTION, id), updates);
}

export async function deleteRestaurant(id: string): Promise<void> {
  const db = getDb();
  const offersQuery = query(
    collection(db, OFFERS_COLLECTION),
    where("restaurantId", "==", id)
  );
  const offersSnap = await getDocs(offersQuery);
  const batch = writeBatch(db);
  offersSnap.docs.forEach((offerDoc) => {
    batch.delete(offerDoc.ref);
  });
  batch.delete(doc(db, RESTAURANTS_COLLECTION, id));
  await batch.commit();
}

export async function getOffers(): Promise<Offer[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getDb();
  const snapshot = await getDocs(collection(db, OFFERS_COLLECTION));
  const list = snapshot.docs.map((d) =>
    mapOffer(d.id, d.data() as Record<string, unknown>)
  );
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getOffersByRestaurant(restaurantId: string): Promise<Offer[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getDb();
  const q = query(
    collection(db, OFFERS_COLLECTION),
    where("restaurantId", "==", restaurantId)
  );
  const snapshot = await getDocs(q);
  const list = snapshot.docs.map((d) =>
    mapOffer(d.id, d.data() as Record<string, unknown>)
  );
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addOffersWithDedupe(
  restaurant: Restaurant,
  candidates: DiscoveredOffer[],
  sourceType: "ai" | "manual"
): Promise<Offer[]> {
  if (!candidates.length) return [];
  const db = getDb();
  const existingOffers = await getOffersByRestaurant(restaurant.id);
  const existingKeys = new Set(
    existingOffers.map(
      (o) => o.dedupeKey || buildOfferDedupeKey(restaurant.id, o.title)
    )
  );

  const inserted: Offer[] = [];
  for (const candidate of candidates) {
    const cleanTitle = candidate.title.trim();
    if (!cleanTitle) continue;
    const dedupeKey = buildOfferDedupeKey(restaurant.id, cleanTitle);
    if (existingKeys.has(dedupeKey)) {
      continue;
    }
    existingKeys.add(dedupeKey);

    const now = new Date().toISOString();
    const payload = {
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantCity: restaurant.city,
      restaurantCategory: restaurant.category,
      title: cleanTitle,
      details: (candidate.details ?? "").trim(),
      expiresAt: (candidate.expiresAt ?? "").trim(),
      sourceUrl: sanitizeUrl(candidate.sourceUrl),
      sourceType,
      isNew: true,
      dedupeKey,
      createdAt: now,
    };

    const ref = await addDoc(collection(db, OFFERS_COLLECTION), payload);
    inserted.push({ id: ref.id, ...payload });
  }

  return inserted;
}

export async function markOfferSeen(offerId: string): Promise<void> {
  const db = getDb();
  await updateDoc(doc(db, OFFERS_COLLECTION, offerId), { isNew: false });
}

export async function markAllOffersSeen(): Promise<void> {
  const db = getDb();
  const q = query(collection(db, OFFERS_COLLECTION), where("isNew", "==", true));
  const snap = await getDocs(q);
  if (snap.empty) return;
  const batch = writeBatch(db);
  snap.docs.forEach((offerDoc) => {
    batch.update(offerDoc.ref, { isNew: false });
  });
  await batch.commit();
}

export async function deleteOffer(offerId: string): Promise<void> {
  const db = getDb();
  await deleteDoc(doc(db, OFFERS_COLLECTION, offerId));
}

export async function getTelegramSettings(): Promise<TelegramSettings> {
  if (!isFirebaseConfigured()) {
    return {
      botToken: "",
      chatId: "",
      enabled: false,
    };
  }
  const db = getDb();
  const snap = await getDoc(doc(db, SETTINGS_COLLECTION, TELEGRAM_DOC_ID));
  if (!snap.exists()) {
    return {
      botToken: "",
      chatId: "",
      enabled: false,
    };
  }
  const data = snap.data() as Record<string, unknown>;
  return {
    botToken: String(data.botToken ?? ""),
    chatId: String(data.chatId ?? ""),
    enabled: Boolean(data.enabled),
    updatedAt: data.updatedAt ? String(data.updatedAt) : undefined,
  };
}

export async function saveTelegramSettings(
  settings: Omit<TelegramSettings, "updatedAt">
): Promise<TelegramSettings> {
  const db = getDb();
  const payload: TelegramSettings = {
    botToken: settings.botToken.trim(),
    chatId: settings.chatId.trim(),
    enabled: settings.enabled,
    updatedAt: new Date().toISOString(),
  };
  await setDoc(doc(db, SETTINGS_COLLECTION, TELEGRAM_DOC_ID), payload, {
    merge: true,
  });
  return payload;
}
