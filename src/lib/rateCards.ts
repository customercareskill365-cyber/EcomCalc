import calendarJson from "@/data/calendar.json";
import categoriesJson from "@/data/categories.json";
import presetsJson from "@/data/product-presets.json";
import amazonRateCardJson from "@/data/rates/amazon/2026-09-07.json";
import flipkartRateCardJson from "@/data/rates/flipkart/2026-08-23.json";
import meeshoRateCardJson from "@/data/rates/meesho/2026-11-12.json";
import taxJson from "@/data/tax.json";
import type { CategoryMeta, FragilityLevel, PlatformId, RateCard, TaxConfig } from "@/engine/types";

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

export type PolyBagPresetId = "mini" | "small" | "medium" | "large";

export interface PolyBagPreset {
  id: PolyBagPresetId;
  shortName: string;
  examples: string;
  label: string;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  volumetricGrams: number;
}

export interface ProductPreset {
  id: string;
  name: string;
  keywords: string[];
  categoryId: string;
  gstPercent: number;
  gstNote: string;
  suggestedSellingPricePaise: number;
  suggestedBuyingCostPaise: number;
  typicalUnitWeightGrams: number;
  polyBagId: PolyBagPresetId;
  fragility: FragilityLevel;
}

export const POLY_BAG_PRESETS: PolyBagPreset[] = [
  {
    id: "mini",
    shortName: "Mini",
    examples: "Jewelry, cables, serum",
    label: "Mini poly bag (jewelry, cables, small items)",
    lengthCm: 15,
    breadthCm: 12,
    heightCm: 2,
    volumetricGrams: 72,
  },
  {
    id: "small",
    shortName: "Small",
    examples: "Kurti, book, pasta, chopper",
    label: "Small poly bag (kurti, T-shirt, book)",
    lengthCm: 20,
    breadthCm: 15,
    heightCm: 5,
    volumetricGrams: 300,
  },
  {
    id: "medium",
    shortName: "Medium",
    examples: "Kurti set, pack of 2 items",
    label: "Medium poly bag (kurti set, 2 items)",
    lengthCm: 28,
    breadthCm: 22,
    heightCm: 4,
    volumetricGrams: 493,
  },
  {
    id: "large",
    shortName: "Large",
    examples: "Pack of 3, bulky items",
    label: "Large poly bag (multi-item / bulky)",
    lengthCm: 35,
    breadthCm: 28,
    heightCm: 5,
    volumetricGrams: 980,
  },
];

export const PRODUCT_PRESETS = presetsJson.presets as ProductPreset[];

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
