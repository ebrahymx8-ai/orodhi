import {
  addOffersWithDedupe,
  getAlertsEnabledRestaurants,
  getRestaurantById,
  updateRestaurant,
} from "@/lib/firestore-service";
import { checkRestaurantOffersWithAI } from "@/lib/gemini";
import { notifyOffersViaTelegram } from "@/lib/telegram";
import type { CheckOffersSummary, Offer, Restaurant } from "@/types";

export async function runOfferCheck(options?: {
  restaurantId?: string;
}): Promise<CheckOffersSummary> {
  const checkedAt = new Date().toISOString();
  let targets: Restaurant[] = [];

  if (options?.restaurantId) {
    const found = await getRestaurantById(options.restaurantId);
    if (found) targets = [found];
  } else {
    targets = await getAlertsEnabledRestaurants();
  }

  const allNewOffers: Offer[] = [];
  const errors: Array<{ restaurantName: string; message: string }> = [];

  for (const restaurant of targets) {
    try {
      const { offers: discovered } = await checkRestaurantOffersWithAI(restaurant);
      await updateRestaurant(restaurant.id, { lastCheckedAt: checkedAt });

      if (discovered.length > 0) {
        const savedNew = await addOffersWithDedupe(restaurant, discovered, "ai");
        if (savedNew.length > 0) {
          allNewOffers.push(...savedNew);
        }
      }
    } catch (error) {
      errors.push({
        restaurantName: restaurant.name,
        message:
          error instanceof Error
            ? error.message
            : "حدث خطأ غير متوقع أثناء فحص العروض",
      });
    }
  }

  let telegramSent = 0;
  if (allNewOffers.length > 0) {
    const tgResult = await notifyOffersViaTelegram(allNewOffers);
    telegramSent = tgResult.sentCount;
    if (tgResult.errors.length > 0) {
      errors.push({
        restaurantName: "تليجرام",
        message: tgResult.errors.join(" | "),
      });
    }
  }

  return {
    checkedRestaurants: targets.length,
    newOffersCount: allNewOffers.length,
    newOffers: allNewOffers,
    telegramSent,
    errors,
    checkedAt,
  };
}
