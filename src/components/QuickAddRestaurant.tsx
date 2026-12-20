"use client";

import { useState } from "react";
import {
  Bell,
  BellOff,
  Check,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  RESTAURANT_CATEGORIES,
  type DiscoveredOffer,
  type FindRestaurantResult,
  type RestaurantCategory,
  type RestaurantLinks,
} from "@/types";
import { CATEGORY_STYLE } from "@/components/CategoryMeta";

interface QuickAddRestaurantProps {
  disabled?: boolean;
  onSaveRestaurant: (payload: {
    name: string;
    city: string;
    category: RestaurantCategory;
    links: RestaurantLinks;
    alertsEnabled: boolean;
    selectedOffers: DiscoveredOffer[];
  }) => Promise<void>;
}

interface EditableOffer extends DiscoveredOffer {
  included: boolean;
}

const EMPTY_LINKS: RestaurantLinks = {
  website: "",
  instagram: "",
  x: "",
  tiktok: "",
};

export function QuickAddRestaurant({
  disabled,
  onSaveRestaurant,
}: QuickAddRestaurantProps) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("مكة");
  const [category, setCategory] = useState<RestaurantCategory>("برجر");

  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [links, setLinks] = useState<RestaurantLinks>(EMPTY_LINKS);
  const [offers, setOffers] = useState<EditableOffer[]>([]);
  const [groundingNote, setGroundingNote] = useState<string | null>(null);
  const [alertsEnabled, setAlertsEnabled] = useState(true);

  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("يرجى كتابة اسم المطعم أولاً.");
      return;
    }

    setError(null);
    setSearching(true);

    try {
      const response = await fetch("/api/find-restaurant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          city: city.trim() || "مكة",
        }),
      });

      const data = (await response.json()) as FindRestaurantResult & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "تعذر جلب بيانات المطعم بالذكاء الاصطناعي.");
      }

      setLinks({
        website: data.links?.website ?? "",
        instagram: data.links?.instagram ?? "",
        x: data.links?.x ?? "",
        tiktok: data.links?.tiktok ?? "",
      });
      setOffers(
        (data.latestOffers ?? []).map((offer) => ({
          ...offer,
          included: true,
        }))
      );
      setGroundingNote(data.note ?? null);
      setReviewOpen(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ غير متوقع أثناء البحث بالذكاء الاصطناعي."
      );
    } finally {
      setSearching(false);
    }
  };

  const handleOpenManualReview = () => {
    if (!name.trim()) {
      setError("يرجى كتابة اسم المطعم أولاً.");
      return;
    }
    setError(null);
    setLinks(EMPTY_LINKS);
    setOffers([]);
    setGroundingNote(null);
    setReviewOpen(true);
  };

  const handleConfirmSave = async () => {
    if (!name.trim()) return;
    setError(null);
    setSaving(true);
    try {
      const selectedOffers: DiscoveredOffer[] = offers
        .filter((o) => o.included && o.title.trim())
        .map(({ title, details, sourceUrl, expiresAt }) => ({
          title: title.trim(),
          details: details.trim(),
          sourceUrl: sourceUrl.trim(),
          expiresAt: expiresAt?.trim() || undefined,
        }));

      await onSaveRestaurant({
        name: name.trim(),
        city: city.trim() || "مكة",
        category,
        links,
        alertsEnabled,
        selectedOffers,
      });

      // Reset form cleanly
      setName("");
      setCity("مكة");
      setCategory("برجر");
      setLinks(EMPTY_LINKS);
      setOffers([]);
      setGroundingNote(null);
      setAlertsEnabled(true);
      setReviewOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر حفظ المطعم في قاعدة البيانات."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetReview = () => {
    setReviewOpen(false);
    setError(null);
  };

  const toggleOfferIncluded = (index: number) => {
    setOffers((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, included: !item.included } : item
      )
    );
  };

  const removeOfferRow = (index: number) => {
    setOffers((prev) => prev.filter((_, idx) => idx !== index));
  };

  return (
    <section className="rounded-3xl border border-slate-800/90 bg-slate-900/75 p-4 sm:p-6 shadow-xl shadow-black/30 backdrop-blur-md">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/20">
            <Plus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              إضافة مطعم جديد
            </h2>
            <p className="text-xs text-slate-400">
              اكتب اسم المطعم ودع الذكاء الاصطناعي يجلب الروابط الرسمية وآخر العروض
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleAiSearch} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label
              htmlFor="restaurant-name"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              اسم المطعم <span className="text-orange-400">*</span>
            </label>
            <input
              id="restaurant-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: البيك، هامبرغيني، بارنز..."
              disabled={searching || saving}
              className="w-full rounded-2xl border border-slate-700/80 bg-slate-950/70 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/25 transition"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="restaurant-city"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              المدينة <span className="text-slate-500">(اختياري)</span>
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="restaurant-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="مكة"
                disabled={searching || saving}
                className="w-full rounded-2xl border border-slate-700/80 bg-slate-950/70 py-3 pr-10 pl-4 text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/25 transition"
              />
            </div>
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="restaurant-category"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              التصنيف
            </label>
            <select
              id="restaurant-category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as RestaurantCategory)
              }
              disabled={searching || saving}
              className="w-full rounded-2xl border border-slate-700/80 bg-slate-950/70 px-4 py-3 text-sm text-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/25 transition"
            >
              {RESTAURANT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-slate-900">
                  {CATEGORY_STYLE[cat].emoji} {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={searching || saving}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-orange-500 via-orange-500 to-amber-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          >
            {searching ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>جاري البحث في جوجل بالذكاء الاصطناعي...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>جلب الروابط والعروض بالذكاء الاصطناعي</span>
              </>
            )}
          </button>

          {!reviewOpen && (
            <button
              type="button"
              onClick={handleOpenManualReview}
              disabled={searching || saving}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-800/60 px-4 py-3.5 text-xs font-semibold text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              إدخال يدوي
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="mt-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}

      {/* Review & Confirm AI Results Panel */}
      {reviewOpen && (
        <div className="mt-5 space-y-5 rounded-2xl border border-orange-500/25 bg-slate-950/75 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-orange-300">
                مراجعة وتأكيد بيانات: {name} ({city || "مكة"})
              </h3>
              <p className="text-xs text-slate-400">
                يمكنك تعديل الروابط يدوياً واختيار العروض المراد حفظها قبل التأكيد
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetReview}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
              aria-label="إغلاق المراجعة"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {groundingNote && (
            <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              {groundingNote}
            </p>
          )}

          {/* Editable Links */}
          <div className="space-y-3">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
              <Globe className="h-4 w-4 text-orange-400" />
              الروابط الرسمية (قابلة للتعديل)
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  الموقع الرسمي
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={links.website}
                  onChange={(e) =>
                    setLinks((prev) => ({ ...prev, website: e.target.value }))
                  }
                  placeholder="https://example.com"
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  إنستغرام (Instagram)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={links.instagram}
                  onChange={(e) =>
                    setLinks((prev) => ({ ...prev, instagram: e.target.value }))
                  }
                  placeholder="https://instagram.com/..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  إكس (X / Twitter)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={links.x}
                  onChange={(e) =>
                    setLinks((prev) => ({ ...prev, x: e.target.value }))
                  }
                  placeholder="https://x.com/..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  تيك توك (TikTok)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={links.tiktok}
                  onChange={(e) =>
                    setLinks((prev) => ({ ...prev, tiktok: e.target.value }))
                  }
                  placeholder="https://tiktok.com/@..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Discovered Offers */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <Tag className="h-4 w-4 text-orange-400" />
                العروض المكتشفة ({offers.length})
              </h4>
            </div>

            {offers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-4 py-4 text-center text-xs text-slate-400">
                لم يتم العثور على عروض حالية مؤكدة الآن — سيتم فحص هذا المطعم تلقائياً عند تفعيل التنبيهات.
              </div>
            ) : (
              <div className="space-y-2">
                {offers.map((offer, idx) => (
                  <div
                    key={`${offer.title}-${idx}`}
                    className={`rounded-xl border p-3 transition ${
                      offer.included
                        ? "border-orange-500/35 bg-orange-500/5"
                        : "border-slate-800 bg-slate-900/40 opacity-60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex flex-1 cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={offer.included}
                          onChange={() => toggleOfferIncluded(idx)}
                          className="mt-1 h-4 w-4 accent-orange-500 rounded"
                        />
                        <div className="space-y-1">
                          <div className="text-xs sm:text-sm font-bold text-white">
                            {offer.title}
                          </div>
                          {offer.details && (
                            <p className="text-xs leading-relaxed text-slate-300">
                              {offer.details}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-slate-400">
                            {offer.expiresAt && (
                              <span>ينتهي: {offer.expiresAt}</span>
                            )}
                            {offer.sourceUrl && (
                              <a
                                href={offer.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-orange-400 hover:underline"
                              >
                                المصدر
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => removeOfferRow(idx)}
                        className="rounded-lg p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition cursor-pointer"
                        aria-label="إزالة العرض"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Alerts Toggle & Save Button */}
          <div className="flex flex-col gap-3 border-t border-slate-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => setAlertsEnabled((prev) => !prev)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                alertsEnabled
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700 bg-slate-800/60 text-slate-400"
              }`}
            >
              {alertsEnabled ? (
                <>
                  <Bell className="h-4 w-4" />
                  <span>التنبيهات مفعّلة لهذا المطعم</span>
                </>
              ) : (
                <>
                  <BellOff className="h-4 w-4" />
                  <span>التنبيهات متوقفة لهذا المطعم</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetReview}
                disabled={saving}
                className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                disabled={saving || disabled}
                className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>جاري الحفظ...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>تأكيد الحفظ في عروضي</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
