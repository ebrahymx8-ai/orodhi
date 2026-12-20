"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Flame,
  Loader2,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Store,
  Tag,
  X,
} from "lucide-react";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  addOffersWithDedupe,
  createRestaurant,
  deleteOffer,
  deleteRestaurant,
  getOffers,
  getRestaurants,
  getTelegramSettings,
  markAllOffersSeen,
  markOfferSeen,
  saveTelegramSettings,
  updateRestaurant,
} from "@/lib/firestore-service";
import {
  RESTAURANT_CATEGORIES,
  type CheckOffersSummary,
  type DiscoveredOffer,
  type Offer,
  type Restaurant,
  type RestaurantCategory,
  type RestaurantLinks,
  type TelegramSettings,
} from "@/types";
import { CATEGORY_STYLE } from "@/components/CategoryMeta";
import { QuickAddRestaurant } from "@/components/QuickAddRestaurant";
import { RestaurantCard } from "@/components/RestaurantCard";
import { EditRestaurantModal } from "@/components/EditRestaurantModal";
import { AddOfferModal } from "@/components/AddOfferModal";
import { OffersTab } from "@/components/OffersTab";
import { TelegramSettingsModal } from "@/components/TelegramSettingsModal";

type ActiveTab = "restaurants" | "offers";

interface ToastMessage {
  id: number;
  type: "success" | "error" | "info";
  text: string;
}

export function OrodhiApp() {
  const firebaseReady = isFirebaseConfigured();

  const [activeTab, setActiveTab] = useState<ActiveTab>("restaurants");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [telegramSettings, setTelegramSettings] = useState<TelegramSettings>({
    botToken: "",
    chatId: "",
    enabled: false,
  });

  const [loadingData, setLoadingData] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "الكل" | RestaurantCategory
  >("الكل");

  const [checkingAll, setCheckingAll] = useState(false);
  const [checkingRestaurantId, setCheckingRestaurantId] = useState<string | null>(
    null
  );

  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(
    null
  );
  const [addOfferTarget, setAddOfferTarget] = useState<Restaurant | null>(null);
  const [showAddOfferModal, setShowAddOfferModal] = useState(false);
  const [showTelegramModal, setShowTelegramModal] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const pushToast = useCallback(
    (type: ToastMessage["type"], text: string) => {
      const id = Date.now();
      setToast({ id, type, text });
      setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 5000);
    },
    []
  );

  const loadAllData = useCallback(async () => {
    if (!firebaseReady) {
      setLoadingData(false);
      return;
    }
    setLoadingData(true);
    try {
      const [restList, offerList, tg] = await Promise.all([
        getRestaurants(),
        getOffers(),
        getTelegramSettings(),
      ]);
      setRestaurants(restList);
      setOffers(offerList);
      setTelegramSettings(tg);
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error
          ? err.message
          : "تعذر تحميل البيانات من Firebase Firestore."
      );
    } finally {
      setLoadingData(false);
    }
  }, [firebaseReady, pushToast]);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  const newOffersCount = useMemo(
    () => offers.filter((o) => o.isNew).length,
    [offers]
  );

  const alertsEnabledCount = useMemo(
    () => restaurants.filter((r) => r.alertsEnabled).length,
    [restaurants]
  );

  const offersCountByRestaurant = useMemo(() => {
    const map = new Map<string, { total: number; newCount: number }>();
    for (const offer of offers) {
      const entry = map.get(offer.restaurantId) ?? { total: 0, newCount: 0 };
      entry.total += 1;
      if (offer.isNew) entry.newCount += 1;
      map.set(offer.restaurantId, entry);
    }
    return map;
  }, [offers]);

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return restaurants.filter((restaurant) => {
      if (selectedCategory !== "الكل" && restaurant.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        restaurant.name.toLowerCase().includes(q) ||
        restaurant.city.toLowerCase().includes(q) ||
        restaurant.category.toLowerCase().includes(q)
      );
    });
  }, [restaurants, selectedCategory, searchQuery]);

  const triggerTelegramNotify = useCallback(async (newOffers: Offer[]) => {
    if (!newOffers.length) return 0;
    try {
      const res = await fetch("/api/telegram/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offers: newOffers }),
      });
      if (!res.ok) return 0;
      const data = (await res.json()) as { sentCount?: number };
      return data.sentCount ?? 0;
    } catch {
      return 0;
    }
  }, []);

  const handleSaveNewRestaurant = async (payload: {
    name: string;
    city: string;
    category: RestaurantCategory;
    links: RestaurantLinks;
    alertsEnabled: boolean;
    selectedOffers: DiscoveredOffer[];
  }) => {
    if (!firebaseReady) {
      throw new Error(
        "إعدادات Firebase Firestore غير مكتملة في .env.local — لا يمكن الحفظ حالياً."
      );
    }

    const created = await createRestaurant({
      name: payload.name,
      city: payload.city,
      category: payload.category,
      links: payload.links,
      alertsEnabled: payload.alertsEnabled,
    });

    setRestaurants((prev) => [created, ...prev]);

    let addedOffers: Offer[] = [];
    if (payload.selectedOffers.length > 0) {
      addedOffers = await addOffersWithDedupe(
        created,
        payload.selectedOffers,
        "ai"
      );
      if (addedOffers.length > 0) {
        setOffers((prev) => [...addedOffers, ...prev]);
        void triggerTelegramNotify(addedOffers);
      }
    }

    pushToast(
      "success",
      addedOffers.length > 0
        ? `تم حفظ "${created.name}" وإضافة ${addedOffers.length} عرض جديد.`
        : `تم حفظ "${created.name}" في قائمة مطاعمك بنجاح.`
    );
  };

  const handleToggleAlerts = async (restaurant: Restaurant) => {
    const nextValue = !restaurant.alertsEnabled;
    await updateRestaurant(restaurant.id, { alertsEnabled: nextValue });
    setRestaurants((prev) =>
      prev.map((r) =>
        r.id === restaurant.id ? { ...r, alertsEnabled: nextValue } : r
      )
    );
    pushToast(
      "info",
      nextValue
        ? `تم تفعيل تنبيهات العروض لمطعم "${restaurant.name}".`
        : `تم إيقاف التنبيهات لمطعم "${restaurant.name}".`
    );
  };

  const handleEditRestaurant = async (
    id: string,
    patch: {
      name: string;
      city: string;
      category: RestaurantCategory;
      links: RestaurantLinks;
    }
  ) => {
    await updateRestaurant(id, patch);
    setRestaurants((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
    pushToast("success", "تم تحديث بيانات وروابط المطعم بنجاح.");
  };

  const handleDeleteRestaurant = async (restaurant: Restaurant) => {
    await deleteRestaurant(restaurant.id);
    setRestaurants((prev) => prev.filter((r) => r.id !== restaurant.id));
    setOffers((prev) => prev.filter((o) => o.restaurantId !== restaurant.id));
    pushToast("info", `تم حذف "${restaurant.name}" من قائمتك.`);
  };

  const handleAddManualOffer = async (
    restaurant: Restaurant,
    offer: DiscoveredOffer
  ) => {
    const inserted = await addOffersWithDedupe(restaurant, [offer], "manual");
    if (inserted.length === 0) {
      pushToast("info", "هذا العرض موجود مسبقاً لنفس المطعم (تم منع التكرار).");
      return;
    }
    setOffers((prev) => [...inserted, ...prev]);
    const sent = await triggerTelegramNotify(inserted);
    pushToast(
      "success",
      sent > 0
        ? "تم حفظ العرض وإرسال إشعار فوري على تليجرام."
        : "تمت إضافة العرض الجديد بنجاح."
    );
  };

  const handleCheckOffers = async (singleRestaurant?: Restaurant) => {
    if (!firebaseReady) {
      pushToast("error", "يرجى إكمال إعدادات Firebase Firestore أولاً.");
      return;
    }

    if (singleRestaurant) {
      setCheckingRestaurantId(singleRestaurant.id);
    } else {
      if (alertsEnabledCount === 0) {
        pushToast(
          "info",
          "لا يوجد مطاعم مفعّل لها التنبيهات حالياً. فعّل التنبيه على مطعم واحد على الأقل."
        );
        return;
      }
      setCheckingAll(true);
    }

    try {
      const response = await fetch("/api/check-offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          singleRestaurant ? { restaurantId: singleRestaurant.id } : {}
        ),
      });

      const data = (await response.json()) as CheckOffersSummary & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "تعذر فحص العروض حالياً.");
      }

      await loadAllData();

      if (data.newOffersCount > 0) {
        const tgNote =
          data.telegramSent > 0
            ? ` وأُرسلت ${data.telegramSent} رسالة عبر تليجرام`
            : "";
        pushToast(
          "success",
          `تم اكتشاف ${data.newOffersCount} عرض جديد${tgNote}!`
        );
        setActiveTab("offers");
      } else if (data.errors.length > 0) {
        pushToast("error", `انتهى الفحص مع ملاحظة: ${data.errors[0].message}`);
      } else {
        pushToast(
          "info",
          `تم فحص ${data.checkedRestaurants} مطعم بنجاح — لا توجد عروض جديدة غير مسجلة حالياً.`
        );
      }
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "فشل تشغيل فحص العروض."
      );
    } finally {
      setCheckingAll(false);
      setCheckingRestaurantId(null);
    }
  };

  const handleMarkOfferSeen = async (offerId: string) => {
    await markOfferSeen(offerId);
    setOffers((prev) =>
      prev.map((o) => (o.id === offerId ? { ...o, isNew: false } : o))
    );
  };

  const handleMarkAllSeen = async () => {
    await markAllOffersSeen();
    setOffers((prev) => prev.map((o) => ({ ...o, isNew: false })));
    pushToast("info", "تم تحديد جميع العروض كمقروءة.");
  };

  const handleDeleteOffer = async (offerId: string) => {
    await deleteOffer(offerId);
    setOffers((prev) => prev.filter((o) => o.id !== offerId));
  };

  const handleSaveTelegram = async (
    settings: Omit<TelegramSettings, "updatedAt">
  ) => {
    const saved = await saveTelegramSettings(settings);
    setTelegramSettings(saved);
  };

  const telegramConnected = Boolean(
    telegramSettings.enabled &&
      telegramSettings.botToken &&
      telegramSettings.chatId
  );

  return (
    <div className="min-h-dvh pb-24 md:pb-12">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090D16]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-orange-600 to-amber-700 text-white shadow-lg shadow-orange-500/25">
              <Flame className="h-6 w-6" />
              <span className="absolute -top-1 -left-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-300 text-[9px] font-black text-slate-950">
                ✦
              </span>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                عروضي
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-400">
                متتبع عروض مطاعمك المفضلة بالذكاء الاصطناعي
              </p>
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTelegramModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-2xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                telegramConnected
                  ? "border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25"
                  : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-sky-500/40 hover:text-sky-300"
              }`}
              title="إعدادات تنبيهات تليجرام"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">تليجرام</span>
              <span
                className={`h-2 w-2 rounded-full ${
                  telegramConnected ? "bg-emerald-400" : "bg-slate-600"
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => void handleCheckOffers()}
              disabled={checkingAll || Boolean(checkingRestaurantId)}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-l from-orange-500 to-amber-500 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              {checkingAll ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>{checkingAll ? "جاري الفحص..." : "فحص العروض الآن"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl space-y-6 px-4 pt-5">
        {/* Missing Firebase Setup Notice */}
        {!firebaseReady && (
          <div className="rounded-3xl border border-amber-500/35 bg-amber-500/10 p-4 text-amber-100">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div className="space-y-1 text-xs leading-relaxed">
                <p className="font-bold text-amber-200">
                  إعدادات Firebase Firestore غير مضافة بعد
                </p>
                <p className="text-amber-100/85">
                  لتفعيل حفظ المطاعم والعروض وتنبيهات تليجرام، انسخ ملف{" "}
                  <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-200">
                    .env.example
                  </code>{" "}
                  إلى{" "}
                  <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-200">
                    .env.local
                  </code>{" "}
                  وأضف مفاتيح{" "}
                  <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-200">
                    NEXT_PUBLIC_FIREBASE_*
                  </code>{" "}
                  و{" "}
                  <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-200">
                    GEMINI_API_KEY
                  </code>
                  .
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Toast Banner */}
        {toast && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-lg ${
              toast.type === "success"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                : toast.type === "error"
                ? "border-rose-500/40 bg-rose-500/15 text-rose-200"
                : "border-sky-500/40 bg-sky-500/15 text-sky-200"
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded-lg p-1 hover:bg-black/20 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Quick Stats + Desktop Navigation Tabs */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Desktop / Tablet Segmented Tabs */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:inline-flex rounded-2xl border border-slate-800 bg-slate-900/80 p-1"
          >
            <button
              type="button"
              onClick={() => setActiveTab("restaurants")}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
                activeTab === "restaurants"
                  ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Store className="h-4 w-4" />
              <span>مطاعمي</span>
              <span className="rounded-full bg-black/25 px-2 py-0.5 text-xs">
                {restaurants.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("offers")}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
                activeTab === "offers"
                  ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Tag className="h-4 w-4" />
              <span>العروض الجديدة</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
                  newOffersCount > 0
                    ? activeTab === "offers"
                      ? "bg-white text-orange-600"
                      : "bg-orange-500 text-white"
                    : "bg-black/25 text-slate-300"
                }`}
              >
                {newOffersCount}
              </span>
            </button>
          </nav>

          {/* Compact Stats Pills */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-slate-300">
              <Store className="h-3.5 w-3.5 text-orange-400" />
              <span>مطاعمي:</span>
              <strong className="text-white">{restaurants.length}</strong>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-slate-300">
              <Bell className="h-3.5 w-3.5 text-emerald-400" />
              <span>مفعّل التنبيه:</span>
              <strong className="text-white">{alertsEnabledCount}</strong>
            </div>
            <button
              type="button"
              onClick={() => void loadAllData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-slate-400 transition hover:text-white cursor-pointer"
              title="تحديث البيانات"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
              />
              <span>تحديث</span>
            </button>
          </div>
        </div>

        {/* Active Tab Content */}
        {activeTab === "restaurants" ? (
          <div className="space-y-6">
            {/* Quick Add Restaurant + AI Search */}
            <QuickAddRestaurant
              disabled={!firebaseReady}
              onSaveRestaurant={handleSaveNewRestaurant}
            />

            {/* Search & Category Filter */}
            <section className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث في مطاعمك بالاسم أو المدينة..."
                    className="w-full rounded-2xl border border-slate-800 bg-slate-900/75 py-3 pr-10 pl-4 text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                {/* Category Chips */}
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("الكل")}
                    className={`shrink-0 rounded-2xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                      selectedCategory === "الكل"
                        ? "border-orange-500 bg-orange-500 text-white shadow-md shadow-orange-500/20"
                        : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white"
                    }`}
                  >
                    الكل ({restaurants.length})
                  </button>

                  {RESTAURANT_CATEGORIES.map((cat) => {
                    const style = CATEGORY_STYLE[cat];
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`shrink-0 inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                          active
                            ? "border-orange-500 bg-orange-500 text-white shadow-md shadow-orange-500/20"
                            : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white"
                        }`}
                      >
                        <span>{style.emoji}</span>
                        <span>{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Restaurant Cards Grid */}
              {loadingData ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[1, 2].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="h-44 animate-pulse rounded-3xl border border-slate-800/70 bg-slate-900/50"
                    />
                  ))}
                </div>
              ) : filteredRestaurants.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-12 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
                    <Store className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {restaurants.length === 0
                      ? "قائمة مطاعمك فارغة حالياً"
                      : "لا توجد مطاعم مطابقة للبحث أو التصنيف"}
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
                    {restaurants.length === 0
                      ? "أضف أول مطعم مفضل لديك من النموذج بالأعلى، وسيبحث الذكاء الاصطناعي تلقائياً عن روابطه الرسمية وأحدث عروضه."
                      : "جرّب تغيير التصنيف إلى «الكل» أو تعديل كلمة البحث."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredRestaurants.map((restaurant) => {
                    const stats = offersCountByRestaurant.get(restaurant.id) ?? {
                      total: 0,
                      newCount: 0,
                    };
                    return (
                      <RestaurantCard
                        key={restaurant.id}
                        restaurant={restaurant}
                        offersCount={stats.total}
                        newOffersCount={stats.newCount}
                        checkingId={checkingRestaurantId}
                        onToggleAlerts={handleToggleAlerts}
                        onCheckSingle={(r) => handleCheckOffers(r)}
                        onEdit={(r) => setEditingRestaurant(r)}
                        onAddOffer={(r) => {
                          setAddOfferTarget(r);
                          setShowAddOfferModal(true);
                        }}
                        onDelete={handleDeleteRestaurant}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        ) : (
          <OffersTab
            offers={offers}
            restaurants={restaurants}
            newOffersCount={newOffersCount}
            onMarkSeen={handleMarkOfferSeen}
            onMarkAllSeen={handleMarkAllSeen}
            onDeleteOffer={handleDeleteOffer}
            onOpenAddOffer={() => {
              setAddOfferTarget(restaurants[0] ?? null);
              setShowAddOfferModal(true);
            }}
            onCheckAllNow={() => handleCheckOffers()}
            checkingAll={checkingAll}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="التنقل السفلي للجوال"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-800/90 bg-[#090D16]/95 px-4 pt-2 backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("restaurants")}
            className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-extrabold transition cursor-pointer ${
              activeTab === "restaurants"
                ? "bg-orange-500 text-white shadow-lg shadow-orange-500/25"
                : "text-slate-400 hover:bg-slate-900 hover:text-white"
            }`}
          >
            <Store className="h-4 w-4" />
            <span>مطاعمي ({restaurants.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("offers")}
            className={`relative flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-extrabold transition cursor-pointer ${
              activeTab === "offers"
                ? "bg-orange-500 text-white shadow-lg shadow-orange-500/25"
                : "text-slate-400 hover:bg-slate-900 hover:text-white"
            }`}
          >
            <Tag className="h-4 w-4" />
            <span>العروض الجديدة</span>
            {newOffersCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                  activeTab === "offers"
                    ? "bg-white text-orange-600"
                    : "bg-orange-500 text-white"
                }`}
              >
                {newOffersCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Modals */}
      {editingRestaurant && (
        <EditRestaurantModal
          restaurant={editingRestaurant}
          onClose={() => setEditingRestaurant(null)}
          onSave={handleEditRestaurant}
        />
      )}

      {showAddOfferModal && restaurants.length > 0 && (
        <AddOfferModal
          restaurants={restaurants}
          initialRestaurantId={addOfferTarget?.id}
          onClose={() => {
            setShowAddOfferModal(false);
            setAddOfferTarget(null);
          }}
          onAddOffer={handleAddManualOffer}
        />
      )}

      {showTelegramModal && (
        <TelegramSettingsModal
          initialSettings={telegramSettings}
          firebaseReady={firebaseReady}
          onClose={() => setShowTelegramModal(false)}
          onSave={handleSaveTelegram}
        />
      )}
    </div>
  );
}
