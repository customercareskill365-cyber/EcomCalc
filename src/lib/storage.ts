import { get, set } from "idb-keyval";
import type { CalculatorInput, PlatformFeeOverrides, PlatformId } from "@/engine/types";
import { createDefaultDraftState, type DraftCalculatorState } from "./defaults";

export interface SavedProduct {
  id: string;
  name: string;
  savedAtIso: string;
  input: CalculatorInput;
  overridesByPlatform: Partial<Record<PlatformId, PlatformFeeOverrides>>;
}

const SAVED_PRODUCTS_KEY = "ecomcalc_saved_products_v1";
const DRAFT_STATE_KEY = "ecomcalc_active_draft_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof indexedDB !== "undefined";
}

export async function loadSavedProducts(): Promise<SavedProduct[]> {
  if (!isBrowser()) return [];
  try {
    const data = await get<SavedProduct[]>(SAVED_PRODUCTS_KEY);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function saveProductToDevice(product: SavedProduct): Promise<SavedProduct[]> {
  const existing = await loadSavedProducts();
  const idx = existing.findIndex((p) => p.id === product.id);
  const next =
    idx >= 0
      ? existing.map((p, i) => (i === idx ? product : p))
      : [product, ...existing];
  if (isBrowser()) {
    try {
      await set(SAVED_PRODUCTS_KEY, next);
    } catch {
      // ignore storage quota failures gracefully
    }
  }
  return next;
}

export async function deleteSavedProduct(id: string): Promise<SavedProduct[]> {
  const existing = await loadSavedProducts();
  const next = existing.filter((p) => p.id !== id);
  if (isBrowser()) {
    try {
      await set(SAVED_PRODUCTS_KEY, next);
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export async function loadActiveDraft(): Promise<DraftCalculatorState> {
  const fallback = createDefaultDraftState();
  if (!isBrowser()) return fallback;
  try {
    const saved = await get<DraftCalculatorState>(DRAFT_STATE_KEY);
    if (saved && saved.input && typeof saved.input.sellingPriceInclGstPaise === "number") {
      return saved;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export async function saveActiveDraft(draft: DraftCalculatorState): Promise<void> {
  if (!isBrowser()) return;
  try {
    await set(DRAFT_STATE_KEY, draft);
  } catch {
    // ignore storage errors
  }
}
