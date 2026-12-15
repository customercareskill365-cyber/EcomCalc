"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Info, ShieldCheck } from "lucide-react";
import { PlaceholderBanner } from "@/components/PlaceholderBanner";
import { TaxDisclaimerFooter } from "@/components/TaxDisclaimerFooter";
import { resolveCategoryDefaultGstPercent } from "@/engine/gst";
import { computeProductScore } from "@/engine/productScore";
import { calculatePlatformProfit } from "@/engine/profit";
import { findShippingSlabWarning } from "@/engine/shipping";
import type { FragilityLevel, PlatformId } from "@/engine/types";
import {
  createDefaultDraftState,
  type DraftCalculatorState,
} from "@/lib/defaults";
import { formatBpsAsPercent, formatINR, formatIsoDateShort } from "@/lib/format";
import {
  CATEGORIES_DATA,
  PLATFORM_ORDER,
  RATE_CARDS,
  TAX_CONFIG,
  getCategoryById,
} from "@/lib/rateCards";
import { loadActiveDraft, saveActiveDraft } from "@/lib/storage";

export default function ProductScorePage() {
  const [draft, setDraft] = useState<DraftCalculatorState>(() =>
    createDefaultDraftState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [platform, setPlatform] = useState<PlatformId>("meesho");

  useEffect(() => {
    let active = true;
    loadActiveDraft().then((loaded) => {
      if (active) {
        setDraft(loaded);
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveActiveDraft(draft);
  }, [draft, hydrated]);

  const categoryMeta = useMemo(
    () => getCategoryById(draft.input.categoryId),
    [draft.input.categoryId]
  );

  const profitResult = useMemo(() => {
    return calculatePlatformProfit(
      draft.input,
      RATE_CARDS[platform],
      TAX_CONFIG,
      draft.overridesByPlatform[platform],
      categoryMeta
    );
  }, [draft.input, draft.overridesByPlatform, platform, categoryMeta]);

  const slabWarning = useMemo(() => {
    const card = RATE_CARDS[platform];
    const table = card.shippingByFulfilment[profitResult.fulfilmentId];
    return findShippingSlabWarning(
      profitResult.chargeableWeight.chargeableWeightGrams,
      table,
      draft.input.shippingZone,
      100
    );
  }, [platform, profitResult, draft.input.shippingZone]);

  const scoreResult = useMemo(() => {
    return computeProductScore({
      categoryMeta,
      platform,
      sellingPriceInclGstPaise: draft.input.sellingPriceInclGstPaise,
      chargeableWeight: profitResult.chargeableWeight,
      shippingSlabWarning: slabWarning,
      profitMarginBps: profitResult.profitMarginBps,
      fragility: draft.fragility,
      competitionRating: draft.competitionRating,
      demandRating: draft.demandRating,
      expectedRtoBpsOverride: draft.input.rtoBps,
      codShareBpsOverride: draft.input.codShareBps,
    });
  }, [
    categoryMeta,
    platform,
    draft.input.sellingPriceInclGstPaise,
    draft.input.rtoBps,
    draft.input.codShareBps,
    draft.fragility,
    draft.competitionRating,
    draft.demandRating,
    profitResult.chargeableWeight,
    profitResult.profitMarginBps,
    slabWarning,
  ]);

  const scoreColor =
    scoreResult.totalScore >= 70
      ? "text-emerald-800 bg-emerald-50 border-emerald-300"
      : scoreResult.totalScore >= 45
        ? "text-amber-900 bg-amber-50 border-amber-300"
        : "text-red-800 bg-red-50 border-red-300";

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Product Score (RTO &amp; Margin Risk)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Transparent 100-point risk breakdown for{" "}
            <strong className="text-slate-900">
              {draft.productName || "your current product"}
            </strong>
            . Every sub-score is shown separately — never a black box.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Edit costs in calculator
        </Link>
      </div>

      <PlaceholderBanner visible={profitResult.usingPlaceholderRates} />

      {/* Honest Disclaimer Box */}
      <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
          <div>
            <p className="font-bold">{scoreResult.disclaimer}</p>
            <p className="mt-1 text-xs text-sky-900">
              No public database gives exact RTO % for a single SKU before launch.
              This score blends published Indian logistics category averages with
              your own margin, weight, and fragility checks.
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <section
        aria-label="Product score inputs"
        className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5 sm:p-5"
      >
        <div>
          <label
            htmlFor="score-platform"
            className="block text-sm font-semibold text-slate-800"
          >
            Platform
          </label>
          <select
            id="score-platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value as PlatformId)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900"
          >
            {PLATFORM_ORDER.map((p) => (
              <option key={p} value={p}>
                {RATE_CARDS[p].platformName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="score-category"
            className="block text-sm font-semibold text-slate-800"
          >
            Category
          </label>
          <select
            id="score-category"
            value={draft.input.categoryId}
            onChange={(e) => {
              const cat = getCategoryById(e.target.value);
              setDraft((prev) => {
                const effectivePrice = Math.max(
                  0,
                  prev.input.sellingPriceInclGstPaise -
                    Math.max(0, prev.input.discountPaise)
                );
                return {
                  ...prev,
                  fragility: cat.defaultFragility,
                  input: {
                    ...prev.input,
                    categoryId: cat.id,
                    productGstPercent: resolveCategoryDefaultGstPercent(
                      cat,
                      effectivePrice,
                      TAX_CONFIG
                    ),
                    rtoBps: cat.defaultRtoPercent * 100,
                    codShareBps: cat.defaultCodPercent * 100,
                    customerReturnBps: cat.defaultReturnPercent * 100,
                  },
                };
              });
            }}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            {CATEGORIES_DATA.categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="score-fragility"
            className="block text-sm font-semibold text-slate-800"
          >
            Fragility / breakage risk
          </label>
          <select
            id="score-fragility"
            value={draft.fragility}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                fragility: e.target.value as FragilityLevel,
              }))
            }
            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            <option value="low">Low (fabric, books, plastic)</option>
            <option value="medium">Medium (metal, jewelry)</option>
            <option value="high">High (glass, liquid, electronics)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="score-competition"
            className="block text-sm font-semibold text-slate-800"
          >
            Competition (1=crowded, 5=open)
          </label>
          <select
            id="score-competition"
            value={draft.competitionRating}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                competitionRating: Number.parseInt(e.target.value, 10) as
                  | 1
                  | 2
                  | 3
                  | 4
                  | 5,
              }))
            }
            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            <option value={1}>1 — Very crowded</option>
            <option value={2}>2 — High competition</option>
            <option value={3}>3 — Moderate</option>
            <option value={4}>4 — Good niche gap</option>
            <option value={5}>5 — Unique product</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="score-demand"
            className="block text-sm font-semibold text-slate-800"
          >
            Demand / season fit (1–5)
          </label>
          <select
            id="score-demand"
            value={draft.demandRating}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                demandRating: Number.parseInt(e.target.value, 10) as
                  | 1
                  | 2
                  | 3
                  | 4
                  | 5,
              }))
            }
            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            <option value={1}>1 — Off-season / low</option>
            <option value={2}>2 — Slow steady</option>
            <option value={3}>3 — Year-round</option>
            <option value={4}>4 — Rising demand</option>
            <option value={5}>5 — Peak festival / trend</option>
          </select>
        </div>
      </section>

      {/* Score Summary + 6 Sub-scores */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div
          className={`flex flex-col justify-between rounded-2xl border p-5 ${scoreColor}`}
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Overall product score
            </div>
            <p className="mt-3 text-5xl font-extrabold tabular-nums">
              {scoreResult.totalScore}
              <span className="text-xl font-semibold opacity-75"> / 100</span>
            </p>
            <p className="mt-1 text-base font-bold">{scoreResult.gradeLabel}</p>
          </div>

          <div className="mt-5 space-y-1 border-t border-current/20 pt-3 text-xs">
            <p className="tabular-nums">
              Platform: <strong>{profitResult.platformName}</strong> · Real profit{" "}
              <strong>{formatINR(profitResult.realProfitPaise)}</strong> (
              {formatBpsAsPercent(profitResult.profitMarginBps)})
            </p>
            <p>
              Rates last checked:{" "}
              <strong>{formatIsoDateShort(profitResult.lastVerified)}</strong>
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">
            Score breakdown (all 6 factors shown separately)
          </h2>

          <div className="space-y-3">
            {scoreResult.subScores.map((sub) => {
              const pct = Math.round((sub.score / sub.maxScore) * 100);
              return (
                <div key={sub.key} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">
                      {sub.label}
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {sub.score} / {sub.maxScore}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-700 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-600">{sub.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Benchmark Sources */}
      <section
        aria-label="Category data sources"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
      >
        <h2 className="text-sm font-bold text-slate-900">
          Category benchmark sources ({categoryMeta.label})
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Benchmark data last verified:{" "}
          <strong>{formatIsoDateShort(CATEGORIES_DATA.lastVerified)}</strong>
        </p>
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {scoreResult.sources.map((src) => (
            <li key={src.url}>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
              >
                {src.name}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <TaxDisclaimerFooter />
    </div>
  );
}
