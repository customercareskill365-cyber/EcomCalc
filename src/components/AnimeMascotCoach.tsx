"use client";

import Image from "next/image";
import type { CalcWarning, PlatformProfitResult, ProductRank } from "@/engine/types";
import { formatBpsAsPercent, formatINR } from "@/lib/format";
import { RankBadge } from "./RankBadge";

interface AnimeMascotCoachProps {
  bestResult: PlatformProfitResult;
  warnings: CalcWarning[];
  rank: ProductRank;
  stressTestActive?: boolean;
}

export function AnimeMascotCoach({
  bestResult,
  warnings,
  rank,
  stressTestActive = false,
}: AnimeMascotCoachProps) {
  const bandEdgeWarning = warnings.find((w) => w.code === "fee_band_edge");
  const gstWarning = warnings.find((w) => w.code === "gst_2500_threshold");
  const puffWarning = warnings.find((w) => w.code === "polybag_puff_risk");

  let mood: "hype" | "focus" | "shock";
  let headline: string;
  let tip: string;

  if (bestResult.realProfitPaise <= 0 || rank === "F") {
    mood = "shock";
    headline = "Careful! You lose money on this setup.";
    tip = stressTestActive
      ? "Even under the +10% RTO stress test, this goes negative. Try a Pack of 2 or raise your price."
      : "Raise your price with the Target-Price Solver below or test a Pack of 2 so one shipping fee covers 2 units.";
  } else if (bandEdgeWarning || gstWarning) {
    mood = "shock";
    headline = "Fee jump alert — you can save money right now!";
    tip = (bandEdgeWarning ?? gstWarning)!.message;
  } else if (puffWarning) {
    mood = "focus";
    headline = "Pack this poly bag flat & tight!";
    tip = puffWarning.message;
  } else if (rank === "S" || rank === "A") {
    mood = "hype";
    headline = `Looking strong on ${bestResult.platformName}!`;
    tip = `You keep ${formatINR(bestResult.realProfitPaise)} real profit (${formatBpsAsPercent(bestResult.profitMarginBps)} margin) per order after estimated RTO.`;
  } else {
    mood = "focus";
    headline = `Tight margin on ${bestResult.platformName} — double-check costs.`;
    tip = `Real profit is ${formatINR(bestResult.realProfitPaise)} (${formatBpsAsPercent(bestResult.profitMarginBps)}). Try a Pack of 2 or check if shipping can stay under 500 g.`;
  }

  const imageSrc =
    mood === "hype"
      ? "/images/mascot-hype.webp"
      : mood === "shock"
        ? "/images/mascot-shock.webp"
        : "/images/mascot-focus.webp";

  const bubbleTint =
    mood === "hype"
      ? "border-emerald-400 bg-emerald-50/90"
      : mood === "shock"
        ? "border-orange-400 bg-orange-50/90"
        : "border-teal-300 bg-teal-50/90";

  return (
    <section
      aria-label="Seller coach tip"
      className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4"
    >
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Image
            src={imageSrc}
            alt="EcomCalc anime seller coach"
            width={76}
            height={76}
            className="h-16 w-16 shrink-0 rounded-2xl border-2 border-slate-900 object-cover shadow-[3px_3px_0px_#0f172a] sm:h-[76px] sm:w-[76px]"
          />
          <div className="sm:hidden">
            <RankBadge rank={rank} size="md" />
          </div>
        </div>

        <div
          className={`relative flex-1 rounded-xl border px-3.5 py-2.5 ${bubbleTint}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-slate-900">{headline}</p>
            <div className="hidden sm:block">
              <RankBadge rank={rank} size="sm" />
            </div>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-700">{tip}</p>
        </div>
      </div>
    </section>
  );
}
