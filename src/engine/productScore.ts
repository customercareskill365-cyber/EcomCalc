import type {
  CategoryMeta,
  PlatformId,
  ProductRank,
  ProductScoreInput,
  ProductScoreResult,
  ProductSubScore,
} from "./types";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export const PRODUCT_SCORE_DISCLAIMER =
  "Estimate from category averages — your real RTO will show after ~50 orders";

/**
 * Computes interconnected platform + category effective COD % and RTO %
 * so both profit calculation and product scoring stay in sync.
 */
export function resolvePlatformRtoAndCodBps(params: {
  categoryMeta: CategoryMeta;
  platform: PlatformId;
  sellingPriceInclGstPaise: number;
  expectedRtoBpsOverride?: number | null;
  codShareBpsOverride?: number | null;
}): { effectiveCodBps: number; effectiveRtoBps: number } {
  const {
    categoryMeta,
    platform,
    sellingPriceInclGstPaise,
    expectedRtoBpsOverride,
    codShareBpsOverride,
  } = params;

  const categoryMidCodPercent =
    (categoryMeta.codBandPercent[0] + categoryMeta.codBandPercent[1]) / 2;
  const platformBiasPercent =
    (categoryMeta.platformCodBiasBps?.[platform] ?? 0) / 100;
  const effectiveCodPercent =
    codShareBpsOverride !== undefined && codShareBpsOverride !== null
      ? clamp(codShareBpsOverride / 100, 0, 100)
      : clamp(categoryMidCodPercent + platformBiasPercent, 0, 100);

  const categoryMidRtoPercent =
    (categoryMeta.rtoBandPercent[0] + categoryMeta.rtoBandPercent[1]) / 2;
  let effectiveRtoPercent =
    expectedRtoBpsOverride !== undefined && expectedRtoBpsOverride !== null
      ? clamp(expectedRtoBpsOverride / 100, 0, 100)
      : categoryMidRtoPercent;

  if (expectedRtoBpsOverride === undefined || expectedRtoBpsOverride === null) {
    // Higher COD share increases RTO risk; lower COD share reduces it
    const codDelta = effectiveCodPercent - categoryMidCodPercent;
    effectiveRtoPercent += codDelta * 0.25;
    if (sellingPriceInclGstPaise > 0 && sellingPriceInclGstPaise < 30000) {
      effectiveRtoPercent += 3;
    }
    if (categoryMeta.fitSensitive) {
      effectiveRtoPercent += 2;
    }
  }

  return {
    effectiveCodBps: Math.round(clamp(effectiveCodPercent * 100, 0, 10000)),
    effectiveRtoBps: Math.round(clamp(effectiveRtoPercent * 100, 0, 10000)),
  };
}

/**
 * Transparent 100-point product score broken into 6 interconnected sub-scores:
 * - RTO risk (35) — linked to category, COD share, price, fit sensitivity, and fragility
 * - COD dependence (15) — linked to category + platform bias
 * - Fragility / damage (10)
 * - Weight & size (10) — linked to chargeable weight & slab jump
 * - Profit margin after RTO (20) — linked directly to calculator profit margin
 * - Competition + demand (10)
 */
export function computeProductScore(input: ProductScoreInput): ProductScoreResult {
  const {
    categoryMeta,
    platform,
    sellingPriceInclGstPaise,
    chargeableWeight,
    shippingSlabWarning,
    profitMarginBps,
    fragility,
    competitionRating,
    demandRating,
    expectedRtoBpsOverride,
    codShareBpsOverride,
  } = input;

  const { effectiveCodBps, effectiveRtoBps } = resolvePlatformRtoAndCodBps({
    categoryMeta,
    platform,
    sellingPriceInclGstPaise,
    expectedRtoBpsOverride,
    codShareBpsOverride,
  });

  const effectiveCodPercent = effectiveCodBps / 100;
  let adjustedRtoPercent = effectiveRtoBps / 100;

  // High fragility adds transit-damage return pressure when using category estimates
  if (
    fragility === "high" &&
    (expectedRtoBpsOverride === undefined || expectedRtoBpsOverride === null)
  ) {
    adjustedRtoPercent += 2;
  }

  // 1. RTO risk (max 35)
  const rtoScore = Math.round(
    clamp(35 * (1 - adjustedRtoPercent / 50), 0, 35)
  );

  // 2. COD dependence (max 15)
  const codScore = Math.round(
    clamp(15 * (1 - effectiveCodPercent / 100), 0, 15)
  );

  // 3. Fragility / damage (max 10)
  const fragilityMap = {
    low: 10,
    medium: 6,
    high: 2,
  } as const;
  const fragilityScore = fragilityMap[fragility];

  // 4. Weight & size (max 10)
  const cw = chargeableWeight.chargeableWeightGrams;
  let weightScore = cw <= 500 ? 10 : cw <= 1000 ? 8 : cw <= 2000 ? 5 : 2;
  if (chargeableWeight.isVolumetric) {
    weightScore -= 2;
  }
  if (shippingSlabWarning !== null) {
    weightScore -= 1;
  }
  weightScore = clamp(weightScore, 0, 10);

  // 5. Profit margin after RTO (max 20) — linear from 0% (0 pts) to 30%+ (20 pts)
  const marginPercent = profitMarginBps / 100;
  const marginScore = Math.round(clamp((marginPercent / 30) * 20, 0, 20));

  // 6. Competition + demand (max 10) — seller self-rating 1..5 each
  const compPts = Math.round(((clamp(competitionRating, 1, 5) - 1) / 4) * 5);
  const demandPts = Math.round(((clamp(demandRating, 1, 5) - 1) / 4) * 5);
  const competitionAndDemandScore = clamp(compPts + demandPts, 0, 10);

  const subScores: ProductSubScore[] = [
    {
      key: "rtoRisk",
      label: "RTO risk",
      score: rtoScore,
      maxScore: 35,
      detail: `Effective RTO ~${adjustedRtoPercent.toFixed(0)}% (category ${categoryMeta.rtoBandPercent[0]}–${categoryMeta.rtoBandPercent[1]}%, adjusted for ${platform} COD & price)`,
    },
    {
      key: "codDependence",
      label: "COD dependence",
      score: codScore,
      maxScore: 15,
      detail: `Est. COD share ~${effectiveCodPercent.toFixed(0)}% on ${platform} (higher COD increases RTO risk)`,
    },
    {
      key: "fragility",
      label: "Fragility / damage",
      score: fragilityScore,
      maxScore: 10,
      detail: `Fragility rated "${fragility}"`,
    },
    {
      key: "weightAndSize",
      label: "Weight & size",
      score: weightScore,
      maxScore: 10,
      detail: chargeableWeight.isVolumetric
        ? `Volumetric weight (${cw} g) beats actual (${chargeableWeight.actualWeightGrams} g)`
        : `Chargeable weight ${cw} g`,
    },
    {
      key: "marginAfterRto",
      label: "Profit margin after RTO",
      score: marginScore,
      maxScore: 20,
      detail: `Net profit margin ${marginPercent.toFixed(1)}% after RTO & fees`,
    },
    {
      key: "competitionAndDemand",
      label: "Competition + demand",
      score: competitionAndDemandScore,
      maxScore: 10,
      detail: `Competition ${competitionRating}/5, Demand ${demandRating}/5 (seller check)`,
    },
  ];

  const totalScore = subScores.reduce((acc, s) => acc + s.score, 0);
  const rank: ProductRank =
    profitMarginBps <= 0 || totalScore < 35
      ? "F"
      : totalScore >= 80 && profitMarginBps >= 2000
        ? "S"
        : totalScore >= 70
          ? "A"
          : totalScore >= 55
            ? "B"
            : "C";

  const gradeLabel =
    profitMarginBps <= 0
      ? "High risk"
      : totalScore >= 70
        ? "Strong fit"
        : totalScore >= 45
          ? "Moderate risk"
          : "High risk";

  return {
    totalScore,
    maxScore: 100,
    rank,
    gradeLabel,
    subScores,
    disclaimer: PRODUCT_SCORE_DISCLAIMER,
    sources: categoryMeta.sources,
  };
}
