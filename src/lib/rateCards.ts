import calendarJson from "@/data/calendar.json";
import categoriesJson from "@/data/categories.json";
import amazonRateCardJson from "@/data/rates/amazon/2026-09-07.json";
import flipkartRateCardJson from "@/data/rates/flipkart/2026-08-23.json";
import meeshoRateCardJson from "@/data/rates/meesho/2026-11-12.json";
import taxJson from "@/data/tax.json";
import type { CategoryMeta, PlatformId, RateCard, TaxConfig } from "@/engine/types";

export interface CalendarMonth {
  monthNumber: number;
  monthName: string;
  shortName: string;
  festivals: string[];
  saleEvents: string[];
  productIdeas: string[];
  relevantCategories: string[];
  stockUpByText: string;
  rtoWarningLevel: "normal" | "elevated" | "high";
  notes: string;
}

export interface CalendarData {
  lastVerified: string;
  note: string;
  sourceUrls: string[];
  months: CalendarMonth[];
}

export const TAX_CONFIG = taxJson as TaxConfig;

export const CATEGORIES_DATA = {
  lastVerified: categoriesJson.lastVerified,
  disclaimer: categoriesJson.disclaimer,
  categories: categoriesJson.categories as CategoryMeta[],
};

export const CALENDAR_DATA = calendarJson as CalendarData;

export const RATE_CARDS: Record<PlatformId, RateCard> = {
  amazon: amazonRateCardJson as RateCard,
  flipkart: flipkartRateCardJson as RateCard,
  meesho: meeshoRateCardJson as RateCard,
};

export const PLATFORM_ORDER: PlatformId[] = ["amazon", "flipkart", "meesho"];

export function getCategoryById(categoryId: string): CategoryMeta {
  return (
    CATEGORIES_DATA.categories.find((c) => c.id === categoryId) ??
    CATEGORIES_DATA.categories[0]
  );
}
