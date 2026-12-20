"use client";

import { useState } from "react";
import { Loader2, Save, X } from "lucide-react";
import {
  RESTAURANT_CATEGORIES,
  type Restaurant,
  type RestaurantCategory,
  type RestaurantLinks,
} from "@/types";

interface EditRestaurantModalProps {
  restaurant: Restaurant;
  onClose: () => void;
  onSave: (
    id: string,
    patch: {
      name: string;
      city: string;
      category: RestaurantCategory;
      links: RestaurantLinks;
    }
  ) => Promise<void>;
}

export function EditRestaurantModal({
  restaurant,
  onClose,
  onSave,
}: EditRestaurantModalProps) {
  const [name, setName] = useState(restaurant.name);
  const [city, setCity] = useState(restaurant.city);
  const [category, setCategory] = useState<RestaurantCategory>(
    restaurant.category
  );
  const [links, setLinks] = useState<RestaurantLinks>({ ...restaurant.links });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("اسم المطعم مطلوب.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(restaurant.id, {
        name: name.trim(),
        city: city.trim() || "مكة",
        category,
        links,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "فشل تحديث بيانات المطعم.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-base font-bold text-white">تعديل بيانات المطعم</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                اسم المطعم
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                المدينة
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              التصنيف
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as RestaurantCategory)
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              {RESTAURANT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-slate-900">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 pt-1">
            <p className="text-xs font-bold text-slate-300">الروابط الرسمية</p>
            <input
              type="url"
              dir="ltr"
              value={links.website}
              onChange={(e) =>
                setLinks((prev) => ({ ...prev, website: e.target.value }))
              }
              placeholder="الموقع الرسمي: https://..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
            />
            <input
              type="url"
              dir="ltr"
              value={links.instagram}
              onChange={(e) =>
                setLinks((prev) => ({ ...prev, instagram: e.target.value }))
              }
              placeholder="إنستغرام: https://instagram.com/..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
            />
            <input
              type="url"
              dir="ltr"
              value={links.x}
              onChange={(e) =>
                setLinks((prev) => ({ ...prev, x: e.target.value }))
              }
              placeholder="إكس: https://x.com/..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
            />
            <input
              type="url"
              dir="ltr"
              value={links.tiktok}
              onChange={(e) =>
                setLinks((prev) => ({ ...prev, tiktok: e.target.value }))
              }
              placeholder="تيك توك: https://tiktok.com/@..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
            />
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
                <Save className="h-4 w-4" />
              )}
              <span>حفظ التغييرات</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
