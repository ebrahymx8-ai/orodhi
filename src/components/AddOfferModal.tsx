"use client";

import { useState } from "react";
import { Loader2, PlusCircle, X } from "lucide-react";
import type { DiscoveredOffer, Restaurant } from "@/types";

interface AddOfferModalProps {
  restaurants: Restaurant[];
  initialRestaurantId?: string;
  onClose: () => void;
  onAddOffer: (restaurant: Restaurant, offer: DiscoveredOffer) => Promise<void>;
}

export function AddOfferModal({
  restaurants,
  initialRestaurantId,
  onClose,
  onAddOffer,
}: AddOfferModalProps) {
  const [restaurantId, setRestaurantId] = useState(
    initialRestaurantId || restaurants[0]?.id || ""
  );
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = restaurants.find((r) => r.id === restaurantId);
    if (!target) {
      setError("يرجى اختيار المطعم.");
      return;
    }
    if (!title.trim()) {
      setError("يرجى إدخال عنوان العرض.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onAddOffer(target, {
        title: title.trim(),
        details: details.trim(),
        expiresAt: expiresAt.trim() || undefined,
        sourceUrl: sourceUrl.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر حفظ العرض.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-base font-bold text-white">إضافة عرض جديد يدوياً</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              المطعم
            </label>
            <select
              value={restaurantId}
              onChange={(e) => setRestaurantId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id} className="bg-slate-900">
                  {r.name} — {r.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              عنوان العرض <span className="text-orange-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: وجبة برجر + مشروب بـ 19 ريال"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              تفاصيل العرض
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="شروط العرض أو كود الخصم أو الفروع المشاركة..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                تاريخ الانتهاء <span className="text-slate-500">(اختياري)</span>
              </label>
              <input
                type="text"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                placeholder="مثال: 2026-12-31 أو نهاية الأسبوع"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                الرابط / المصدر <span className="text-slate-500">(اختياري)</span>
              </label>
              <input
                type="url"
                dir="ltr"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-400 disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PlusCircle className="h-4 w-4" />
              )}
              <span>حفظ وإرسال تنبيه</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
