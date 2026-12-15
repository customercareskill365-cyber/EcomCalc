"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Target } from "lucide-react";
import { solveTargetPrice } from "@/engine/solveTargetPrice";
import type {
  CalculatorInput,
  CategoryMeta,
  PlatformFeeOverrides,
  PlatformId,
} from "@/engine/types";
import {
  formatBpsAsPercent,
  formatINR,
  rupeesToPaise,
} from "@/lib/format";
import { PLATFORM_ORDER, RATE_CARDS, TAX_CONFIG } from "@/lib/rateCards";

interface TargetPriceSolverProps {
  baseInput: CalculatorInput;
  overridesByPlatform: Partial<Record<PlatformId, PlatformFeeOverrides>>;
  categoryMeta: CategoryMeta;
  onApplySellingPrice: (pricePaise: number, productGstPercent: number) => void;
}

export function TargetPriceSolver({
  baseInput,
  overridesByPlatform,
  categoryMeta,
  onApplySellingPrice,
}: TargetPriceSolverProps) {
  const [targetRupees, setTargetRupees] = useState("150");
  const [platform, setPlatform] = useState<PlatformId>("flipkart");

  const targetProfitPaise = useMemo(() => {
    const parsed = Number.parseFloat(targetRupees || "0");
    return Number.isFinite(parsed) ? rupeesToPaise(parsed) : 0;
  }, [targetRupees]);

  const solution = useMemo(() => {
    return solveTargetPrice({
      targetProfitPaise,
      baseInput,
      rateCard: RATE_CARDS[platform],
      taxConfig: TAX_CONFIG,
      overrides: overridesByPlatform[platform],
      categoryMeta,
    });
  }, [targetProfitPaise, baseInput, platform, overridesByPlatform, categoryMeta]);

  return (
    <section
      aria-label="Target profit price solver"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-start gap-2.5">
        <Target className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Target-price solver
          </h2>
          <p className="text-xs text-slate-600">
            Find the lowest listing price that earns your target real profit
            (handles fee band jumps and the ₹2,500 GST threshold automatically).
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="solver-target-profit"
            className="block text-sm font-semibold text-slate-800"
          >
            Target real profit (₹)
          </label>
          <div className="relative mt-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-semibold text-slate-500"
            >
              ₹
            </span>
            <input
              id="solver-target-profit"
              type="number"
              inputMode="decimal"
              min="0"
              step="10"
              value={targetRupees}
              onChange={(e) => setTargetRupees(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 text-base font-semibold text-slate-900 tabular-nums"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="solver-platform"
            className="block text-sm font-semibold text-slate-800"
          >
            On platform
          </label>
          <select
            id="solver-platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value as PlatformId)}
            className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900"
          >
            {PLATFORM_ORDER.map((p) => (
              <option key={p} value={p}>
                {RATE_CARDS[p].platformName}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col justify-end">
          {solution.found && solution.recommendedPricePaise !== null && solution.resultAtPrice ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-900">
                  Lowest selling price
                </p>
                <p className="text-xl font-extrabold text-emerald-900 tabular-nums">
                  {formatINR(solution.recommendedPricePaise)}
                </p>
                <p className="text-[11px] text-emerald-800 tabular-nums">
                  Earns {formatINR(solution.resultAtPrice.realProfitPaise)} (
                  {formatBpsAsPercent(solution.resultAtPrice.profitMarginBps)})
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onApplySellingPrice(
                    solution.recommendedPricePaise! +
                      Math.max(0, baseInput.discountPaise),
                    solution.resultAtPrice!.outputGstPaise > 0 &&
                      categoryMeta.isApparelOrFootwear &&
                      solution.recommendedPricePaise! >
                        TAX_CONFIG.apparelFootwearGstRule.thresholdInclGstPaise
                      ? TAX_CONFIG.apparelFootwearGstRule.rateAbovePercent
                      : baseInput.productGstPercent
                  )
                }
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Use price
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
              {solution.reason ?? "Could not solve target price."}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
