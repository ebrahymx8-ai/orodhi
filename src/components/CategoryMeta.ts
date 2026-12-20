import type { RestaurantCategory } from "@/types";

export const CATEGORY_STYLE: Record<
  RestaurantCategory,
  { emoji: string; badgeClass: string }
> = {
  برجر: {
    emoji: "🍔",
    badgeClass:
      "bg-amber-500/15 text-amber-300 border border-amber-500/30",
  },
  شاورما: {
    emoji: "🌯",
    badgeClass:
      "bg-orange-500/15 text-orange-300 border border-orange-500/30",
  },
  قهوة: {
    emoji: "☕",
    badgeClass:
      "bg-yellow-700/20 text-yellow-200 border border-yellow-600/30",
  },
  صحي: {
    emoji: "🥗",
    badgeClass:
      "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
  },
  أخرى: {
    emoji: "🍽️",
    badgeClass:
      "bg-slate-500/15 text-slate-300 border border-slate-500/30",
  },
};

export function formatArabicDate(isoDate?: string): string {
  if (!isoDate) return "";
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;
    return new Intl.DateTimeFormat("ar-SA", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return isoDate;
  }
}
