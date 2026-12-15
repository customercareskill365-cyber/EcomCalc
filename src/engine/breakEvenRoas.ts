import type { BreakEvenRoasResult } from "./types";

/**
 * Computes maximum ad spend per order and break-even ROAS / ACoS.
 * Break-even ROAS = effective selling price / real profit before ads.
 */
export function computeBreakEvenRoas(params: {
  effectiveSellingPricePaise: number;
  realProfitBeforeAdsPaise: number;
}): BreakEvenRoasResult {
  const { effectiveSellingPricePaise, realProfitBeforeAdsPaise } = params;

  if (effectiveSellingPricePaise <= 0 || realProfitBeforeAdsPaise <= 0) {
    return {
      maxAdSpendPaise: 0,
      breakEvenRoas: null,
      breakEvenAcosPercent: null,
      isProfitableBeforeAds: false,
    };
  }

  const breakEvenRoas = Number(
    (effectiveSellingPricePaise / realProfitBeforeAdsPaise).toFixed(2)
  );
  const breakEvenAcosPercent = Number(
    ((realProfitBeforeAdsPaise / effectiveSellingPricePaise) * 100).toFixed(1)
  );

  return {
    maxAdSpendPaise: realProfitBeforeAdsPaise,
    breakEvenRoas,
    breakEvenAcosPercent,
    isProfitableBeforeAds: true,
  };
}
