import { describe, expect, it } from "vitest";
import categoriesJson from "@/data/categories.json";
import presetsJson from "@/data/product-presets.json";
import taxJson from "@/data/tax.json";
import {
  calculateAllPlatforms,
  calculatePlatformProfit,
  simulateComboPacks,
} from "@/engine/profit";
import type { CalculatorInput, CategoryMeta, RateCard, TaxConfig } from "@/engine/types";

const taxConfig = taxJson as TaxConfig;
const categories = categoriesJson.categories as CategoryMeta[];
const kurtiCategory = categories.find((c) => c.id === "apparel_kurti")!;

function makeTestRateCard(overrides?: Partial<RateCard>): RateCard {
  return {
    platform: "meesho",
    platformName: "Test Platform",
    effectiveFrom: "2026-11-12",
    lastVerified: "2026-12-15",
    placeholder: false,
    sourceUrls: ["https://example.com/rates"],
    fulfilmentModes: [{ id: "standard", label: "Standard", description: "Standard" }],
    defaultFulfilment: "standard",
    commissionByCategory: {
      default: [{ maxPricePaise: null, rateBps: 0 }],
    },
    closingFeesByFulfilment: {
      standard: [{ maxPricePaise: null, feePaise: 0 }],
    },
    collectionFees: {
      prepaid: [{ maxPricePaise: null, rateBps: 0, fixedPaise: 0 }],
      cod: [{ maxPricePaise: null, rateBps: 0, fixedPaise: 0 }],
    },
    shippingByFulfilment: {
      standard: {
        volumetricDivisor: 5000,
        mode: "flat_national",
        slabs: [
          { upToGrams: 500, ratesPaise: { flat: 6000 } },
          { upToGrams: 1000, ratesPaise: { flat: 9000 } },
          { upToGrams: null, additionalStepGrams: 500, ratesPaise: { flat: 3000 } },
        ],
      },
    },
    returnsAndRtoByFulfilment: {
      standard: {
        rto: {
          chargeForwardShipping: true,
          returnShippingFlatPaise: 0,
          returnShippingPercentOfForwardBps: 0,
        },
        customerReturn: {
          flatReverseShippingPaise: 9500,
          reverseShippingPercentOfForwardBps: null,
        },
      },
    },
    penalties: {
      lateDispatchPaise: null,
      sellerCancellationBps: null,
      wrongWeightDisputeNote: "Check panel",
    },
    ...overrides,
  };
}

function makeBaseInput(overrides?: Partial<CalculatorInput>): CalculatorInput {
  return {
    sellingPriceInclGstPaise: 49900,
    discountPaise: 0,
    productGstPercent: 5,
    buyingCostPaise: 20000,
    hasPurchaseGstBill: true,
    packagingCostPaise: 2000,
    actualWeightGrams: 400,
    lengthCm: 20,
    breadthCm: 15,
    heightCm: 5,
    categoryId: "apparel_kurti",
    sellerStateCode: "MH",
    shipWithinStateOnly: false,
    gstStatus: "registered",
    rtoBps: 2000,
    customerReturnBps: 500,
    codShareBps: 7000,
    adSpendPaise: 0,
    returnDamageAllowancePaise: 0,
    shippingZone: "national",
    fulfilmentByPlatform: {
      amazon: "easy_ship",
      flipkart: "standard",
      meesho: "standard",
    },
    ...overrides,
  };
}

describe("profit.ts", () => {
  it("reproduces the PLAN.md section 2.3 worked example using a test-only rate card", () => {
    const rateCard = makeTestRateCard();
    const input = makeBaseInput();

    const result = calculatePlatformProfit(
      input,
      rateCard,
      taxConfig,
      undefined,
      kurtiCategory
    );

    expect(result.saleExclGstPaise).toBe(47524);
    expect(result.outputGstPaise).toBe(2376);
    expect(result.purchaseExclGstPaise).toBe(19048);
    expect(result.purchaseGstPaise).toBe(952);
    expect(result.platformFeeGstPaise).toBe(1080);
    expect(result.netGstPayablePaise).toBe(344);
    expect(result.carriedForwardCreditPaise).toBe(0);
    expect(result.expectedRtoCostPaise).toBe(1600);
    expect(result.expectedReturnCostPaise).toBe(775);

    // Real profit ≈ ₹181, TCS+TDS ≈ ₹2.85 (0.5% on 475.24 + 0.1% on 499 = 2.88)
    expect(Math.round(result.realProfitPaise / 100)).toBe(181);
    expect(Math.abs(result.totalHeldBackPaise - 285)).toBeLessThanOrEqual(5);
    expect(result.cashInBankPaise).toBe(
      result.realProfitPaise - result.totalHeldBackPaise
    );

    // Waterfall must reconcile from selling price down to real profit
    const start = result.waterfall.find((s) => s.kind === "start")!.amountPaise;
    const totalDeductions = result.waterfall
      .filter((s) => s.kind === "deduction")
      .reduce((sum, s) => sum + s.amountPaise, 0);
    expect(start - totalDeductions).toBe(result.realProfitPaise);
  });

  it("shows lower profit when seller is not GST-registered vs GST-registered", () => {
    const rateCard = makeTestRateCard();
    const registered = calculatePlatformProfit(
      makeBaseInput({ gstStatus: "registered" }),
      rateCard,
      taxConfig
    );
    const unregistered = calculatePlatformProfit(
      makeBaseInput({ gstStatus: "unregistered" }),
      rateCard,
      taxConfig
    );
    const enrolment = calculatePlatformProfit(
      makeBaseInput({ gstStatus: "enrolment" }),
      rateCard,
      taxConfig
    );

    expect(registered.inputTaxCreditPaise).toBe(2032);
    expect(unregistered.inputTaxCreditPaise).toBe(0);
    expect(enrolment.inputTaxCreditPaise).toBe(0);
    expect(registered.realProfitPaise).toBeGreaterThan(unregistered.realProfitPaise);
    expect(unregistered.realProfitPaise).toBe(enrolment.realProfitPaise);
  });

  it("charges higher shipping slab when volumetric weight beats actual weight", () => {
    const rateCard = makeTestRateCard();
    const compact = calculatePlatformProfit(
      makeBaseInput({ actualWeightGrams: 400, lengthCm: 20, breadthCm: 15, heightCm: 5 }),
      rateCard,
      taxConfig
    );
    const bulky = calculatePlatformProfit(
      makeBaseInput({ actualWeightGrams: 400, lengthCm: 30, breadthCm: 25, heightCm: 10 }),
      rateCard,
      taxConfig
    );

    expect(compact.chargeableWeight.chargeableWeightGrams).toBe(400);
    expect(bulky.chargeableWeight.chargeableWeightGrams).toBe(1500);
    expect(bulky.chargeableWeight.isVolumetric).toBe(true);
    expect(bulky.forwardShippingPaise).toBe(12000);
    expect(bulky.realProfitPaise).toBeLessThan(compact.realProfitPaise);
  });

  it("detects zero-commission band edge jumps and warns when pricing just above ₹1,000", () => {
    const amazonStyleCard = makeTestRateCard({
      platform: "amazon",
      platformName: "Amazon Test",
      commissionByCategory: {
        apparel_kurti: [
          { maxPricePaise: 100000, rateBps: 0 },
          { maxPricePaise: null, rateBps: 1500 },
        ],
      },
    });

    const atBandEdge = calculatePlatformProfit(
      makeBaseInput({ sellingPriceInclGstPaise: 100000 }),
      amazonStyleCard,
      taxConfig,
      undefined,
      kurtiCategory
    );
    const justAboveEdge = calculatePlatformProfit(
      makeBaseInput({ sellingPriceInclGstPaise: 100500 }),
      amazonStyleCard,
      taxConfig,
      undefined,
      kurtiCategory
    );

    expect(atBandEdge.commissionPaise).toBe(0);
    expect(justAboveEdge.commissionPaise).toBe(15075);
    expect(justAboveEdge.realProfitPaise).toBeLessThan(atBandEdge.realProfitPaise);
    expect(
      justAboveEdge.warnings.some((w) => w.code === "fee_band_edge")
    ).toBe(true);
  });

  it("emits apparel/footwear ₹2,500 GST threshold warning", () => {
    const rateCard = makeTestRateCard();
    const res = calculatePlatformProfit(
      makeBaseInput({
        sellingPriceInclGstPaise: 255000,
        productGstPercent: 18,
      }),
      rateCard,
      taxConfig,
      undefined,
      kurtiCategory
    );

    expect(
      res.warnings.some((w) => w.code === "gst_2500_threshold")
    ).toBe(true);
  });

  it("flags null fees as 'not set — enter your own fee' and lets user override clear them", () => {
    const rateCard = makeTestRateCard({
      returnsAndRtoByFulfilment: {
        standard: {
          rto: {
            chargeForwardShipping: true,
            returnShippingFlatPaise: null,
            returnShippingPercentOfForwardBps: null,
          },
          customerReturn: {
            flatReverseShippingPaise: 10000,
            reverseShippingPercentOfForwardBps: null,
          },
        },
      },
    });

    const withoutOverride = calculatePlatformProfit(
      makeBaseInput(),
      rateCard,
      taxConfig
    );
    expect(withoutOverride.missingFees).toHaveLength(1);
    expect(withoutOverride.missingFees[0].message).toBe(
      "not set — enter your own fee"
    );

    const withOverride = calculatePlatformProfit(
      makeBaseInput(),
      rateCard,
      taxConfig,
      { rtoReturnShippingPaise: 5000 }
    );
    expect(withOverride.missingFees).toHaveLength(0);
    expect(withOverride.rtoReturnShippingPaise).toBe(5000);
  });

  it("compares all 3 platforms and highlights the best real profit platform", () => {
    const amazon = makeTestRateCard({
      platform: "amazon",
      platformName: "Amazon.in",
      commissionByCategory: { default: [{ maxPricePaise: null, rateBps: 1000 }] },
    });
    const flipkart = makeTestRateCard({
      platform: "flipkart",
      platformName: "Flipkart",
      commissionByCategory: { default: [{ maxPricePaise: null, rateBps: 1500 }] },
    });
    const meesho = makeTestRateCard({
      platform: "meesho",
      platformName: "Meesho",
      commissionByCategory: { default: [{ maxPricePaise: null, rateBps: 0 }] },
    });

    const summary = calculateAllPlatforms(
      makeBaseInput(),
      { amazon, flipkart, meesho },
      taxConfig,
      undefined,
      kurtiCategory
    );

    expect(summary.bestPlatform).toBe("meesho");
    expect(summary.anyPlaceholderInUse).toBe(false);
  });

  it("simulates Pack of 2 and Pack of 3 boosting profit on low-price light items", () => {
    const amazon = makeTestRateCard({ platform: "amazon", platformName: "Amazon.in" });
    const flipkart = makeTestRateCard({ platform: "flipkart", platformName: "Flipkart" });
    const meesho = makeTestRateCard({ platform: "meesho", platformName: "Meesho" });

    const singleLowPriceInput = makeBaseInput({
      sellingPriceInclGstPaise: 16900,
      buyingCostPaise: 6500,
      packagingCostPaise: 1500,
      actualWeightGrams: 200,
      lengthCm: 15,
      breadthCm: 12,
      heightCm: 2,
      categoryId: "fmcg_books",
      productGstPercent: 5,
    });

    const sims = simulateComboPacks({
      singleUnitInput: singleLowPriceInput,
      rateCards: { amazon, flipkart, meesho },
      taxConfig,
      categoryMeta: categories.find((c) => c.id === "fmcg_books")!,
    });

    expect(sims).toHaveLength(3);
    const pack1 = sims[0];
    const pack2 = sims[1];
    expect(pack2.staysUnder500g).toBe(true);
    expect(pack2.bestRealProfitPaise).toBeGreaterThan(pack1.bestRealProfitPaise * 2);
  });

  it("validates all starter product presets against categories.json and tax.json", () => {
    const validCategoryIds = new Set(categories.map((c) => c.id));
    const validGstSlabs = new Set(taxConfig.gstSlabsPercent);

    expect(presetsJson.presets.length).toBeGreaterThanOrEqual(45);
    for (const preset of presetsJson.presets) {
      expect(validCategoryIds.has(preset.categoryId)).toBe(true);
      expect(validGstSlabs.has(preset.gstPercent)).toBe(true);
      expect(preset.suggestedSellingPricePaise).toBeGreaterThan(0);
      expect(preset.typicalUnitWeightGrams).toBeGreaterThan(0);
    }
  });
});
