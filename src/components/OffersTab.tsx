"use client";

import { useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCheck,
  ExternalLink,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import type { Offer, Restaurant } from "@/types";
import { CATEGORY_STYLE, formatArabicDate } from "@/components/CategoryMeta";

interface OffersTabProps {
  offers: Offer[];
  restaurants: Restaurant[];
  newOffersCount: number;
  onMarkSeen: (offerId: string) => Promise<void>;
  onMarkAllSeen: () => Promise<void>;
  onDeleteOffer: (offerId: string) => Promise<void>;
  onOpenAddOffer: () => void;
  onCheckAllNow: () => Promise<void>;
  checkingAll: boolean;
}

export function OffersTab({
  offers,
  restaurants,
  newOffersCount,
  onMarkSeen,
  onMarkAllSeen,
  onDeleteOffer,
  onOpenAddOffer,
  onCheckAllNow,
  checkingAll,
}: OffersTabProps) {
  const [search, setSearch] = useState("");
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>("all");
  const [onlyNew, setOnlyNew] = useState(false);

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offers.filter((offer) => {
      if (selectedRestaurantId !== "all" && offer.restaurantId !== selectedRestaurantId) {
        return false;
      }
      if (onlyNew && !offer.isNew) {
        return false;
      }
      if (!q) return true;
      return (
        offer.title.toLowerCase().includes(q) ||
        offer.details.toLowerCase().includes(q) ||
        offer.restaurantName.toLowerCase().includes(q)
      );
    });
  }, [offers, selectedRestaurantId, onlyNew, search]);

  return (
    <section className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-3xl border border-slate-800/90 bg-slate-900/70 p-4 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white">
              العروض الجديدة والمكتشفة
            </h2>
            <p className="text-xs text-slate-400">
              يتم جمع عروض مطاعمك تلقائياً دون تكرار مع إمكانية الإضافة اليدوية
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {newOffersCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllSeen}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 cursor-pointer"
              >
                <CheckCheck className="h-4 w-4" />
                <span>تحديد الكل كمقروء</span>
              </button>
            )}

            {restaurants.length > 0 && (
              <button
                type="button"
                onClick={onOpenAddOffer}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-orange-500/20 transition hover:bg-orange-400 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة عرض يدوي</span>
              </button>
            )}
          </div>
        </div>

        {/* Search & Filter */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث في العروض أو اسم المطعم..."
              className="w-full rounded-2xl border border-slate-800 bg-slate-950/80 py-2.5 pr-10 pl-4 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={selectedRestaurantId}
              onChange={(e) => setSelectedRestaurantId(e.target.value)}
              className="w-full rounded-2xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="all" className="bg-slate-900">
                جميع المطاعم ({offers.length})
              </option>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id} className="bg-slate-900">
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => setOnlyNew((prev) => !prev)}
              className={`w-full rounded-2xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer ${
                onlyNew
                  ? "border-orange-500 bg-orange-500/20 text-orange-200"
                  : "border-slate-800 bg-slate-950/80 text-slate-400 hover:text-white"
              }`}
            >
              الجديدة فقط ({newOffersCount})
            </button>
          </div>
        </div>
      </div>

      {/* Offers List */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
            <Tag className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-white">
            لا توجد عروض مطابقة حالياً
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
            {restaurants.length === 0
              ? "أضف مطاعمك المفضلة أولاً ليبدأ عروضي في البحث عن أحدث عروضها."
              : "اضغط على «فحص العروض الآن» للبحث بالذكاء الاصطناعي عن أحدث عروض مطاعمك المفعّلة."}
          </p>
          {restaurants.length > 0 && (
            <button
              type="button"
              onClick={onCheckAllNow}
              disabled={checkingAll}
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-orange-500/25 hover:bg-orange-400 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>{checkingAll ? "جاري فحص العروض..." : "فحص العروض الآن"}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredOffers.map((offer) => {
            const cat =
              CATEGORY_STYLE[offer.restaurantCategory] ?? CATEGORY_STYLE["أخرى"];

            return (
              <article
                key={offer.id}
                className={`relative flex flex-col justify-between rounded-3xl border p-4 sm:p-5 transition ${
                  offer.isNew
                    ? "border-orange-500/45 bg-gradient-to-b from-orange-500/10 via-slate-900/85 to-slate-900/90 shadow-lg shadow-orange-950/30"
                    : "border-slate-800/90 bg-slate-900/65"
                }`}
              >
                <div className="space-y-3">
                  {/* Top metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-orange-300">
                        {offer.restaurantName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${cat.badgeClass}`}
                      >
                        {cat.emoji} {offer.restaurantCategory}
                      </span>
                      <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300">
                        {offer.sourceType === "ai" ? "ذكاء اصطناعي" : "يدوي"}
                      </span>
                    </div>

                    {offer.isNew && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow shadow-orange-500/40">
                        جديد
                      </span>
                    )}
                  </div>

                  {/* Title & Details */}
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold leading-snug text-white">
                      {offer.title}
                    </h3>
                    {offer.details && (
                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-300">
                        {offer.details}
                      </p>
                    )}
                  </div>

                  {/* Expiry & Timestamp */}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    {offer.expiresAt && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 text-amber-300">
                        <CalendarClock className="h-3.5 w-3.5" />
                        ينتهي: {offer.expiresAt}
                      </span>
                    )}
                    <span>أُضيف: {formatArabicDate(offer.createdAt)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  {offer.sourceUrl ? (
                    <a
                      href={offer.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (offer.isNew) void onMarkSeen(offer.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-orange-300 transition hover:bg-orange-500 hover:text-white"
                    >
                      <span>الرابط / المصدر</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      بدون رابط خارجي
                    </span>
                  )}

                  <div className="flex items-center gap-1.5">
                    {offer.isNew && (
                      <button
                        type="button"
                        onClick={() => onMarkSeen(offer.id)}
                        className="rounded-xl border border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                      >
                        تمت المشاهدة
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteOffer(offer.id)}
                      className="rounded-xl p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                      title="حذف العرض"
                      aria-label="حذف العرض"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
