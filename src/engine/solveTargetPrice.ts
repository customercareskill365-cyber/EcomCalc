import { calculatePlatformProfit } from "./profit";
import type {
  CalculatorInput,
  CategoryMeta,
  PlatformFeeOverrides,
  RateCard,
  TargetPriceSolution,
  TaxConfig,
} from "./types";

export interface SolveTargetPriceParams {
  targetProfitPaise: number;
  baseInput: CalculatorInput;
  rateCard: RateCard;
  taxConfig: TaxConfig;
  overrides?: PlatformFeeOverrides;
  categoryMeta?: CategoryMeta;
  minSearchPricePaise?: number;
  maxSearchPricePaise?: number;
  applyApparelGstThreshold?: boolean;
}

function buildEffectiveInputAtPrice(
  baseInput: CalculatorInput,
  priceInclGstPaise: number,
  taxConfig: TaxConfig,
  categoryMeta: CategoryMeta | undefined,
  applyApparelGstThreshold: boolean
): CalculatorInput {
  let productGstPercent = baseInput.productGstPercent;
  if (
    applyApparelGstThreshold &&
    categoryMeta?.isApparelOrFootwear &&
    baseInput.productGstPercent === taxConfig.apparelFootwearGstRule.rateAtOrBelowPercent &&
    priceInclGstPaise > taxConfig.apparelFootwearGstRule.thresholdInclGstPaise
  ) {
    productGstPercent = taxConfig.apparelFootwearGstRule.rateAbovePercent;
  }

  return {
    ...baseInput,
    sellingPriceInclGstPaise:
      priceInclGstPaise + Math.max(0, Math.round(baseInput.discountPaise)),
    productGstPercent,
  };
}

/**
 * Finds the lowest selling price (effective price after discount, in whole-rupee 100-paise increments)
 * that achieves at least `targetProfitPaise` real profit on the selected platform.
 * Uses ascending search across fee-band anchors + coarse/fine rupee steps instead of algebra
 * so non-monotonic commission/closing/GST band jumps are handled accurately.
 */
export function solveTargetPrice(
  params: SolveTargetPriceParams
): TargetPriceSolution {
  const {
    targetProfitPaise,
    baseInput,
    rateCard,
    taxConfig,
    overrides,
    categoryMeta,
    minSearchPricePaise = 1000,
    maxSearchPricePaise = 5000000,
    applyApparelGstThreshold = true,
  } = params;

  const minPrice = Math.max(100, Math.round(minSearchPricePaise / 100) * 100);
  const maxPrice = Math.max(minPrice, Math.round(maxSearchPricePaise / 100) * 100);

  const requestedFulfilment =
    baseInput.fulfilmentByPlatform[rateCard.platform] ?? rateCard.defaultFulfilment;

  // Gather all fee/tax discontinuities so no band-edge peak is skipped
  const anchorSet = new Set<number>();
  anchorSet.add(minPrice);
  anchorSet.add(maxPrice);

  const coarseStep = 2000; // ₹20 steps
  for (let p = minPrice; p <= maxPrice; p += coarseStep) {
    anchorSet.add(p);
  }

  const commissionBands =
    rateCard.commissionByCategory[baseInput.categoryId] ??
    rateCard.commissionByCategory.default ??
    [];
  const closingBands = rateCard.closingFeesByFulfilment[requestedFulfilment] ?? [];

  for (const band of [...commissionBands, ...closingBands]) {
    if (band.maxPricePaise !== null) {
      if (band.maxPricePaise >= minPrice && band.maxPricePaise <= maxPrice) {
        anchorSet.add(band.maxPricePaise);
      }
      if (band.maxPricePaise + 100 >= minPrice && band.maxPricePaise + 100 <= maxPrice) {
        anchorSet.add(band.maxPricePaise + 100);
      }
    }
  }

  if (categoryMeta?.isApparelOrFootwear) {
    const thr = taxConfig.apparelFootwearGstRule.thresholdInclGstPaise;
    if (thr >= minPrice && thr <= maxPrice) {
      anchorSet.add(thr);
    }
    if (thr + 100 >= minPrice && thr + 100 <= maxPrice) {
      anchorSet.add(thr + 100);
    }
  }

  const anchors = Array.from(anchorSet).sort((a, b) => a - b);

  let prevAnchor = minPrice;
  for (const anchor of anchors) {
    const evalInput = buildEffectiveInputAtPrice(
      baseInput,
      anchor,
      taxConfig,
      categoryMeta,
      applyApparelGstThreshold
    );
    const res = calculatePlatformProfit(
      evalInput,
      rateCard,
      taxConfig,
      overrides,
      categoryMeta,
      { skipWarnings: true }
    );

    if (res.realProfitPaise >= targetProfitPaise) {
      // Scan upward in ₹1 (100 paise) increments from prevAnchor to anchor to get the exact lowest rupee price
      const scanStart = Math.max(minPrice, prevAnchor);
      for (let rupeePrice = scanStart; rupeePrice <= anchor; rupeePrice += 100) {
        const fineInput = buildEffectiveInputAtPrice(
          baseInput,
          rupeePrice,
          taxConfig,
          categoryMeta,
          applyApparelGstThreshold
        );
        const fineRes = calculatePlatformProfit(
          fineInput,
          rateCard,
          taxConfig,
          overrides,
          categoryMeta
        );
        if (fineRes.realProfitPaise >= targetProfitPaise) {
          return {
            found: true,
            platform: rateCard.platform,
            targetProfitPaise,
            recommendedPricePaise: rupeePrice,
            resultAtPrice: fineRes,
          };
        }
      }
    }

    prevAnchor = anchor;
  }

  return {
    found: false,
    platform: rateCard.platform,
    targetProfitPaise,
    recommendedPricePaise: null,
    resultAtPrice: null,
    reason: `No price up to ₹${Math.round(maxPrice / 100).toLocaleString("en-IN")} achieves that profit with current costs and fees.`,
  };
}
