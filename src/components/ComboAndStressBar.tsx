"use client";

import { useMemo } from "react";
import { Flame, PackagePlus, RotateCcw, ShieldAlert } from "lucide-react";
import { simulateComboPacks } from "@/engine/profit";
import type {
  CalculatorInput,
  CategoryMeta,
  PackSimulationItem,
  PlatformFeeOverrides,
  PlatformId,
} from "@/engine/types";
import { formatINR } from "@/lib/format";
import { RATE_CARDS, TAX_CONFIG } from "@/lib/rateCards";

interface ComboAndStressBarProps {
  baseInput: CalculatorInput;
  overridesByPlatform: Partial<Record<PlatformId, PlatformFeeOverrides>>;
  categoryMeta: CategoryMeta;
  stressTestActive: boolean;
  onToggleStressTest: (next: boolean) => void;
  activePackBackup: CalculatorInput | null;
  onApplyComboPack: (item: PackSimulationItem) => void;
  onRestoreSinglePack: () => void;
}

export function ComboAndStressBar({
  baseInput,
  overridesByPlatform,
  categoryMeta,
  stressTestActive,
  onToggleStressTest,
  activePackBackup,
  onApplyComboPack,
  onRestoreSinglePack,
}: ComboAndStressBarProps) {
  const effectiveForCombo = activePackBackup ?? baseInput;

  const packResults = useMemo(() => {
    return simulateComboPacks({
      singleUnitInput: effectiveForCombo,
      rateCards: RATE_CARDS,
      taxConfig: TAX_CONFIG,
      overridesByPlatform,
      categoryMeta,
    });
  }, [effectiveForCombo, overridesByPlatform, categoryMeta]);

  const singleProfit = packResults[0]?.bestRealProfitPaise ?? 0;

  return (
    <section
      aria-label="Combo pack simulator and worst-case stress test"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      {/* Worst-case RTO stress test toggle */}
      <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50/80 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-bold text-amber-950">
              Worst-case stress test (+10% extra RTO &amp; +3% extra returns)
            </p>
            <p className="text-xs text-amber-900">
              Test if your product still earns money during a bad festive week or
              high-COD month.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={stressTestActive}
          onClick={() => onToggleStressTest(!stressTestActive)}
          className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
            stressTestActive
              ? "border-amber-900 bg-amber-600 text-white shadow-[2px_2px_0px_#78350f]"
              : "border-amber-400 bg-white text-amber-950 hover:bg-amber-100"
          }`}
        >
          <Flame className="h-4 w-4" aria-hidden="true" />
          <span>{stressTestActive ? "Stress Test ON" : "Turn ON Stress Test"}</span>
        </button>
      </div>

      {/* Single vs Pack of 2 vs Pack of 3 combo booster */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PackagePlus className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Single vs. Pack of 2 / Pack of 3 (save shipping by bundling)
            </h2>
          </div>
          {activePackBackup && (
            <button
              type="button"
              onClick={onRestoreSinglePack}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Back to 1 pc
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {packResults.map((item) => {
            const isPackBeat =
              item.packCount > 1 &&
              item.bestRealProfitPaise > singleProfit * item.packCount;
            const bestName = item.bestPlatform
              ? RATE_CARDS[item.bestPlatform].platformName
              : "Best";
            const isCurrentlyLoaded =
              (item.packCount === 1 && !activePackBackup) ||
              (activePackBackup !== null &&
                baseInput.buyingCostPaise === item.inputUsed.buyingCostPaise &&
                baseInput.sellingPriceInclGstPaise ===
                  item.inputUsed.sellingPriceInclGstPaise);

            return (
              <div
                key={item.packCount}
                className={`flex flex-col justify-between rounded-xl border p-3 ${
                  isCurrentlyLoaded
                    ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-700/20"
                    : isPackBeat
                      ? "border-emerald-400 bg-emerald-50/60"
                      : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-sm font-extrabold text-slate-900">
                      {item.packCount === 1
                        ? "Single (1 pc)"
                        : `Pack of ${item.packCount}`}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.staysUnder500g
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-orange-100 text-orange-900"
                      }`}
                    >
                      {item.packWeightGrams} g{" "}
                      {item.staysUnder500g ? "≤ 500 g" : "> 500 g"}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-600 tabular-nums">
                    List price {formatINR(item.packSellingPricePaise)} · Best on{" "}
                    <strong>{bestName}</strong>
                  </p>
                  <p
                    className={`mt-1.5 text-xl font-extrabold tabular-nums ${
                      item.bestRealProfitPaise >= 0
                        ? "text-emerald-800"
                        : "text-red-700"
                    }`}
                  >
                    {formatINR(item.bestRealProfitPaise)}
                    <span className="ml-1 text-xs font-semibold text-slate-600">
                      / order
                    </span>
                  </p>
                  {item.packCount > 1 && (
                    <p className="text-[11px] font-medium text-slate-600 tabular-nums">
                      ({formatINR(item.profitPerUnitPaise)} per piece)
                    </p>
                  )}
                </div>

                {item.packCount > 1 && (
                  <button
                    type="button"
                    onClick={() => onApplyComboPack(item)}
                    className="mt-2.5 min-h-[38px] w-full rounded-lg border border-teal-700 bg-white px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-700 hover:text-white"
                  >
                    {isCurrentlyLoaded
                      ? `Loaded Pack of ${item.packCount}`
                      : `Load Pack of ${item.packCount}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
