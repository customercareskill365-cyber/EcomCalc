"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Layers, PlusCircle, Trash2 } from "lucide-react";
import { PlaceholderBanner } from "@/components/PlaceholderBanner";
import { RankBadge } from "@/components/RankBadge";
import { TaxDisclaimerFooter } from "@/components/TaxDisclaimerFooter";
import { computeProductScore } from "@/engine/productScore";
import { calculateAllPlatforms } from "@/engine/profit";
import { findShippingSlabWarning } from "@/engine/shipping";
import { createDefaultCalculatorInput, createDefaultDraftState } from "@/lib/defaults";
import { formatBpsAsPercent, formatINR, formatIsoDateShort } from "@/lib/format";
import { PLATFORM_ORDER, RATE_CARDS, TAX_CONFIG, getCategoryById } from "@/lib/rateCards";
import {
  deleteSavedProduct,
  loadSavedProducts,
  saveActiveDraft,
  saveProductToDevice,
  type SavedProduct,
} from "@/lib/storage";

export default function ComparePage() {
  const router = useRouter();
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadSavedProducts().then((items) => {
      if (active) {
        setProducts(items);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const evaluated = useMemo(() => {
    return products.map((product) => {
      const cat = getCategoryById(product.input.categoryId);
      const summary = calculateAllPlatforms(
        product.input,
        RATE_CARDS,
        TAX_CONFIG,
        product.overridesByPlatform,
        cat
      );
      const bestPlatform = summary.bestPlatform ?? "meesho";
      const bestRes = summary.results[bestPlatform];
      const slabWarn = findShippingSlabWarning(
        bestRes.chargeableWeight.chargeableWeightGrams,
        RATE_CARDS[bestPlatform].shippingByFulfilment[bestRes.fulfilmentId],
        product.input.shippingZone,
        100
      );
      const score = computeProductScore({
        categoryMeta: cat,
        platform: bestPlatform,
        sellingPriceInclGstPaise: product.input.sellingPriceInclGstPaise,
        chargeableWeight: bestRes.chargeableWeight,
        shippingSlabWarning: slabWarn,
        profitMarginBps: bestRes.profitMarginBps,
        fragility: cat.defaultFragility,
        competitionRating: 3,
        demandRating: 4,
        expectedRtoBpsOverride: product.input.rtoBps,
        codShareBpsOverride: product.input.codShareBps,
      });
      return { product, category: cat, summary, rank: score.rank };
    });
  }, [products]);

  const anyPlaceholderInUse = evaluated.some(
    (e) => e.summary.anyPlaceholderInUse
  );

  const handleLoadIntoCalculator = async (item: SavedProduct) => {
    const baseDraft = createDefaultDraftState();
    const cat = getCategoryById(item.input.categoryId);
    await saveActiveDraft({
      ...baseDraft,
      productName: item.name,
      input: item.input,
      overridesByPlatform: item.overridesByPlatform,
      fragility: cat.defaultFragility,
    });
    router.push("/");
  };

  const handleDelete = async (id: string) => {
    const next = await deleteSavedProduct(id);
    setProducts(next);
  };

  const handleAddSampleProducts = async () => {
    const kurtiInput = createDefaultCalculatorInput("apparel_kurti");
    const kitchenInput = {
      ...createDefaultCalculatorInput("home_kitchen"),
      sellingPriceInclGstPaise: 59900,
      buyingCostPaise: 24000,
      packagingCostPaise: 2500,
      actualWeightGrams: 550,
      lengthCm: 22,
      breadthCm: 16,
      heightCm: 8,
    };

    await saveProductToDevice({
      id: "sample-cotton-kurti",
      name: "Cotton Printed Kurti (Sample)",
      savedAtIso: "2026-12-15",
      input: kurtiInput,
      overridesByPlatform: {},
    });
    const updated = await saveProductToDevice({
      id: "sample-garlic-chopper",
      name: "Mini Kitchen Chopper (Sample)",
      savedAtIso: "2026-12-15",
      input: kitchenInput,
      overridesByPlatform: {},
    });
    setProducts(updated);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Saved Products Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Stored locally on this device in IndexedDB (works offline, no login
            needed).
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 self-start rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          New calculation
        </Link>
      </div>

      <PlaceholderBanner visible={anyPlaceholderInUse || products.length === 0} />

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Loading saved products from your device...
        </div>
      ) : evaluated.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Layers className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            No products saved on this device yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Save any product from the Profit Calculator using{" "}
            <strong>&ldquo;Save to Compare&rdquo;</strong>, or load two starter
            products to see how side-by-side comparison works.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleAddSampleProducts}
              className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Load 2 sample products
            </button>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Go to calculator
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {evaluated.map(({ product, category, summary, rank }) => {
            const best = summary.bestPlatform
              ? summary.results[summary.bestPlatform]
              : null;
            return (
              <article
                key={product.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
              >
                <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">
                        {product.name}
                      </h2>
                      <RankBadge rank={rank} size="sm" />
                    </div>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {category.label} · Sell{" "}
                      {formatINR(product.input.sellingPriceInclGstPaise)} · Cost{" "}
                      {formatINR(product.input.buyingCostPaise)} · Saved{" "}
                      {formatIsoDateShort(product.savedAtIso)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadIntoCalculator(product)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-900 hover:bg-teal-100"
                    >
                      Open in calculator
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(product.id)}
                      aria-label={`Delete ${product.name}`}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {PLATFORM_ORDER.map((p) => {
                    const res = summary.results[p];
                    const isBest = best?.platform === p;
                    return (
                      <div
                        key={p}
                        className={`rounded-xl border p-3 ${
                          isBest
                            ? "border-emerald-500 bg-emerald-50/70"
                            : "border-slate-200 bg-slate-50/70"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-900">
                            {res.platformName}
                          </span>
                          {isBest && (
                            <span className="rounded-full bg-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-950">
                              Best
                            </span>
                          )}
                        </div>
                        <p
                          className={`mt-1 text-xl font-extrabold tabular-nums ${
                            res.realProfitPaise >= 0
                              ? "text-emerald-800"
                              : "text-red-700"
                          }`}
                        >
                          {formatINR(res.realProfitPaise)}
                        </p>
                        <p className="text-xs text-slate-600 tabular-nums">
                          Margin {formatBpsAsPercent(res.profitMarginBps)} · Cash{" "}
                          {formatINR(res.cashInBankPaise)}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                          Break-even ROAS:{" "}
                          {res.breakEven.breakEvenRoas !== null
                            ? `${res.breakEven.breakEvenRoas}x`
                            : "N/A"}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-3 text-[11px] text-slate-500">
                  Rates last checked:{" "}
                  {formatIsoDateShort(RATE_CARDS.amazon.lastVerified)} (Amazon),{" "}
                  {formatIsoDateShort(RATE_CARDS.flipkart.lastVerified)} (Flipkart),{" "}
                  {formatIsoDateShort(RATE_CARDS.meesho.lastVerified)} (Meesho)
                </p>
              </article>
            );
          })}
        </div>
      )}

      <TaxDisclaimerFooter />
    </div>
  );
}
