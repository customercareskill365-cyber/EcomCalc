import { describe, expect, it } from "vitest";
import categoriesJson from "@/data/categories.json";
import taxJson from "@/data/tax.json";
import { solveTargetPrice } from "@/engine/solveTargetPrice";
import type { CalculatorInput, CategoryMeta, RateCard, TaxConfig } from "@/engine/types";

const taxConfig = taxJson as TaxConfig;
const categories = categoriesJson.categories as CategoryMeta[];
const kitchenCategory = categories.find((c) => c.id === "home_kitchen")!;

function makeBandJumpCard(): RateCard {
  return {
    platform: "amazon",
    platformName: "Amazon Test",
    effectiveFrom: "2026-09-07",
    lastVerified: "2026-12-15",
    placeholder: false,
    sourceUrls: [],
    fulfilmentModes: [{ id: "easy_ship", label: "Easy Ship", description: "Easy Ship" }],
    defaultFulfilment: "easy_ship",
    commissionByCategory: {
      home_kitchen: [
        { maxPricePaise: 100000, rateBps: 0 },
        { maxPricePaise: null, rateBps: 1500 },
      ],
      default: [
        { maxPricePaise: 100000, rateBps: 0 },
        { maxPricePaise: null, rateBps: 1500 },
      ],
    },
    closingFeesByFulfilment: {
      easy_ship: [{ maxPricePaise: null, feePaise: 2000 }],
    },
    collectionFees: {
      prepaid: [{ maxPricePaise: null, rateBps: 0, fixedPaise: 0 }],
      cod: [{ maxPricePaise: null, rateBps: 0, fixedPaise: 0 }],
    },
    shippingByFulfilment: {
      easy_ship: {
        volumetricDivisor: 5000,
        mode: "flat_national",
        slabs: [{ upToGrams: 500, ratesPaise: { flat: 6500 } }],
      },
    },
    returnsAndRtoByFulfilment: {
      easy_ship: {
        rto: {
          chargeForwardShipping: true,
          returnShippingFlatPaise: 0,
          returnShippingPercentOfForwardBps: 0,
        },
        customerReturn: {
          flatReverseShippingPaise: 6500,
          reverseShippingPercentOfForwardBps: null,
        },
      },
    },
    penalties: {
      lateDispatchPaise: null,
      sellerCancellationBps: null,
      wrongWeightDisputeNote: "",
    },
  };
}

const baseInput: CalculatorInput = {
  sellingPriceInclGstPaise: 50000,
  discountPaise: 0,
  productGstPercent: 18,
  buyingCostPaise: 45000,
  hasPurchaseGstBill: true,
  packagingCostPaise: 2000,
  actualWeightGrams: 400,
  lengthCm: 15,
  breadthCm: 15,
  heightCm: 5,
  categoryId: "home_kitchen",
  sellerStateCode: "MH",
  shipWithinStateOnly: false,
  gstStatus: "registered",
  rtoBps: 1000,
  customerReturnBps: 500,
  codShareBps: 5000,
  adSpendPaise: 0,
  returnDamageAllowancePaise: 0,
  shippingZone: "national",
  fulfilmentByPlatform: {
    amazon: "easy_ship",
    flipkart: "standard",
    meesho: "standard",
  },
};

describe("solveTargetPrice.ts", () => {
  it("finds the lowest whole-rupee selling price that hits target profit", () => {
    const rateCard = makeBandJumpCard();
    const solution = solveTargetPrice({
      targetProfitPaise: 15000,
      baseInput,
      rateCard,
      taxConfig,
      categoryMeta: kitchenCategory,
    });

    expect(solution.found).toBe(true);
    expect(solution.recommendedPricePaise).not.toBeNull();
    expect(solution.resultAtPrice!.realProfitPaise).toBeGreaterThanOrEqual(15000);
  });

  it("finds the price BEFORE a 0%-to-15% commission band jump when profit dips above ₹1,000", () => {
    const rateCard = makeBandJumpCard();
    // Target ₹300 profit: achievable around ~₹960-₹995 BEFORE the ₹1,000 -> 15% jump
    const solution = solveTargetPrice({
      targetProfitPaise: 30000,
      baseInput,
      rateCard,
      taxConfig,
      categoryMeta: kitchenCategory,
    });

    expect(solution.found).toBe(true);
    expect(solution.recommendedPricePaise!).toBeLessThanOrEqual(100000);
    expect(solution.resultAtPrice!.realProfitPaise).toBeGreaterThanOrEqual(30000);
  });

  it("returns found: false when target profit is unreachable inside search cap", () => {
    const rateCard = makeBandJumpCard();
    const solution = solveTargetPrice({
      targetProfitPaise: 5000000,
      baseInput,
      rateCard,
      taxConfig,
      maxSearchPricePaise: 200000,
    });

    expect(solution.found).toBe(false);
    expect(solution.recommendedPricePaise).toBeNull();
  });
});
