import { describe, expect, it } from "vitest";
import { computeBreakEvenRoas } from "@/engine/breakEvenRoas";

describe("breakEvenRoas.ts", () => {
  it("computes break-even ROAS and max ad spend per order", () => {
    const result = computeBreakEvenRoas({
      effectiveSellingPricePaise: 49900,
      realProfitBeforeAdsPaise: 18100,
    });

    expect(result.isProfitableBeforeAds).toBe(true);
    expect(result.maxAdSpendPaise).toBe(18100);
    expect(result.breakEvenRoas).toBeCloseTo(2.76, 2);
    expect(result.breakEvenAcosPercent).toBeCloseTo(36.3, 1);
  });

  it("returns null break-even ROAS when product loses money before ads", () => {
    const result = computeBreakEvenRoas({
      effectiveSellingPricePaise: 49900,
      realProfitBeforeAdsPaise: -2500,
    });

    expect(result.isProfitableBeforeAds).toBe(false);
    expect(result.maxAdSpendPaise).toBe(0);
    expect(result.breakEvenRoas).toBeNull();
    expect(result.breakEvenAcosPercent).toBeNull();
  });
});
