"use client";

import { useState } from "react";
import {
  Bell,
  BellOff,
  Edit3,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  PlusCircle,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import type { Restaurant } from "@/types";
import { CATEGORY_STYLE, formatArabicDate } from "@/components/CategoryMeta";

interface RestaurantCardProps {
  restaurant: Restaurant;
  offersCount: number;
  newOffersCount: number;
  checkingId: string | null;
  onToggleAlerts: (restaurant: Restaurant) => Promise<void>;
  onCheckSingle: (restaurant: Restaurant) => Promise<void>;
  onEdit: (restaurant: Restaurant) => void;
  onAddOffer: (restaurant: Restaurant) => void;
  onDelete: (restaurant: Restaurant) => Promise<void>;
}

export function RestaurantCard({
  restaurant,
  offersCount,
  newOffersCount,
  checkingId,
  onToggleAlerts,
  onCheckSingle,
  onEdit,
  onAddOffer,
  onDelete,
}: RestaurantCardProps) {
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const catStyle = CATEGORY_STYLE[restaurant.category] ?? CATEGORY_STYLE["أخرى"];
  const isCheckingThis = checkingId === restaurant.id;

  const linkItems = [
    { key: "website", label: "الموقع", url: restaurant.links.website },
    { key: "instagram", label: "إنستغرام", url: restaurant.links.instagram },
    { key: "x", label: "إكس", url: restaurant.links.x },
    { key: "tiktok", label: "تيك توك", url: restaurant.links.tiktok },
  ].filter((item) => Boolean(item.url));

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onToggleAlerts(restaurant);
    } finally {
      setToggling(false);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        `هل تريد حذف "${restaurant.name}" وجميع عروضه المرتبطة به؟`
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      await onDelete(restaurant);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article className="group relative flex flex-col justify-between rounded-3xl border border-slate-800/90 bg-slate-900/70 p-4 sm:p-5 shadow-lg shadow-black/25 backdrop-blur-sm transition hover:border-slate-700/90 hover:bg-slate-900/90">
      <div>
        {/* Top Row: Name + Alert Toggle */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base sm:text-lg font-extrabold text-white">
                {restaurant.name}
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${catStyle.badgeClass}`}
              >
                <span>{catStyle.emoji}</span>
                <span>{restaurant.category}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-500" />
                {restaurant.city}
              </span>
              <span className="inline-flex items-center gap-1">
                <Tag className="h-3.5 w-3.5 text-orange-400/80" />
                {offersCount} عرض
                {newOffersCount > 0 && (
                  <span className="rounded-full bg-orange-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                    {newOffersCount} جديد
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Alerts Toggle */}
          <button
            type="button"
            onClick={handleToggle}
            disabled={toggling}
            title={
              restaurant.alertsEnabled
                ? "التنبيهات مفعّلة — اضغط للإيقاف"
                : "التنبيهات متوقفة — اضغط للتفعيل"
            }
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              restaurant.alertsEnabled
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                : "border-slate-700 bg-slate-800/70 text-slate-400 hover:text-slate-200"
            }`}
          >
            {toggling ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : restaurant.alertsEnabled ? (
              <Bell className="h-3.5 w-3.5" />
            ) : (
              <BellOff className="h-3.5 w-3.5" />
            )}
            <span>{restaurant.alertsEnabled ? "مفعّل" : "متوقف"}</span>
          </button>
        </div>

        {/* Official Links */}
        <div className="mt-4">
          {linkItems.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {linkItems.map((link) => (
                <a
                  key={link.key}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-orange-500/40 hover:bg-orange-500/10 hover:text-orange-200"
                >
                  <Globe className="h-3 w-3 text-orange-400" />
                  <span>{link.label}</span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              لا توجد روابط مضافة بعد — يمكنك إضافتها من زر التعديل.
            </p>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onCheckSingle(restaurant)}
            disabled={Boolean(checkingId)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500/15 border border-orange-500/30 px-3 py-1.5 text-xs font-semibold text-orange-300 transition hover:bg-orange-500/25 disabled:opacity-50 cursor-pointer"
          >
            {isCheckingThis ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{isCheckingThis ? "جاري الفحص..." : "فحص العروض"}</span>
          </button>

          <button
            type="button"
            onClick={() => onAddOffer(restaurant)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-800/60 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>عرض يدوي</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(restaurant)}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white cursor-pointer"
            title="تعديل الروابط والبيانات"
            aria-label="تعديل المطعم"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
            title="حذف المطعم"
            aria-label="حذف المطعم"
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {restaurant.lastCheckedAt && (
        <div className="mt-2 text-[11px] text-slate-500">
          آخر فحص ذكي: {formatArabicDate(restaurant.lastCheckedAt)}
        </div>
      )}
    </article>
  );
}
