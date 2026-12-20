export type RestaurantCategory =
  | "برجر"
  | "شاورما"
  | "قهوة"
  | "صحي"
  | "أخرى";

export const RESTAURANT_CATEGORIES: RestaurantCategory[] = [
  "برجر",
  "شاورما",
  "قهوة",
  "صحي",
  "أخرى",
];

export interface RestaurantLinks {
  website: string;
  instagram: string;
  x: string;
  tiktok: string;
}

export interface DiscoveredOffer {
  title: string;
  details: string;
  sourceUrl: string;
  expiresAt?: string;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface FindRestaurantResult {
  links: RestaurantLinks;
  latestOffers: DiscoveredOffer[];
  groundingSources: GroundingSource[];
  note?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  category: RestaurantCategory;
  links: RestaurantLinks;
  alertsEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  lastCheckedAt?: string;
}

export interface Offer {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantCity: string;
  restaurantCategory: RestaurantCategory;
  title: string;
  details: string;
  expiresAt: string;
  sourceUrl: string;
  sourceType: "ai" | "manual";
  isNew: boolean;
  dedupeKey: string;
  createdAt: string;
}

export interface TelegramSettings {
  botToken: string;
  chatId: string;
  enabled: boolean;
  updatedAt?: string;
}

export interface CheckOffersSummary {
  checkedRestaurants: number;
  newOffersCount: number;
  newOffers: Offer[];
  telegramSent: number;
  errors: Array<{ restaurantName: string; message: string }>;
  checkedAt: string;
}
