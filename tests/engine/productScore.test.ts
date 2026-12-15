import { describe, expect, it } from "vitest";
import categoriesJson from "@/data/categories.json";
import {
  PRODUCT_SCORE_DISCLAIMER,
  computeProductScore,
} from "@/engine/productScore";
import type { CategoryMeta } from "@/engine/types";

const categories = categoriesJson.categories as CategoryMeta[];
const booksCategory = categories.find((c) => c.id === "fmcg_books")!;
const kurtiCategory = categories.find((c) => c.id === "apparel_kurti")!;

describe("productScore.ts", () => {
  it("produces 6 sub-scores summing to total out of 100 with sources and disclaimer", () => {
    const result = computeProductScore({
      categoryMeta: booksCategory,
      platform: "amazon",
      sellingPriceInclGstPaise: 49900,
      chargeableWeight: {
        actualWeightGrams: 350,
        volumetricWeightGrams: 250,
        chargeableWeightGrams: 350,
        isVolumetric: false,
      },
      shippingSlabWarning: null,
      profitMarginBps: 2500,
      fragility: "low",
      competitionRating: 4,
      demandRating: 4,
    });

    expect(result.maxScore).toBe(100);
    expect(result.subScores).toHaveLength(6);
    expect(result.subScores.map((s) => s.maxScore)).toEqual([35, 15, 10, 10, 20, 10]);

    const sum = result.subScores.reduce((acc, s) => acc + s.score, 0);
    expect(result.totalScore).toBe(sum);
    expect(result.totalScore).toBeGreaterThanOrEqual(70);
    expect(result.gradeLabel).toBe("Strong fit");
    expect(result.disclaimer).toBe(PRODUCT_SCORE_DISCLAIMER);
    expect(result.sources.length).toBeGreaterThan(0);
  });

  it("scores high-RTO fragile bulky items lower than low-RTO compact items", () => {
    const safeItem = computeProductScore({
      categoryMeta: booksCategory,
      platform: "amazon",
      sellingPriceInclGstPaise: 59900,
      chargeableWeight: {
        actualWeightGrams: 300,
        volumetricWeightGrams: 200,
        chargeableWeightGrams: 300,
        isVolumetric: false,
      },
      shippingSlabWarning: null,
      profitMarginBps: 2800,
      fragility: "low",
      competitionRating: 4,
      demandRating: 4,
    });

    const riskyItem = computeProductScore({
      categoryMeta: kurtiCategory,
      platform: "meesho",
      sellingPriceInclGstPaise: 24900,
      chargeableWeight: {
        actualWeightGrams: 400,
        volumetricWeightGrams: 1200,
        chargeableWeightGrams: 1200,
        isVolumetric: true,
      },
      shippingSlabWarning: { gramsToCut: 50, savingsPaise: 2500, targetSlabGrams: 500 },
      profitMarginBps: 400,
      fragility: "high",
      competitionRating: 1,
      demandRating: 2,
    });

    expect(riskyItem.totalScore).toBeLessThan(safeItem.totalScore);
    expect(riskyItem.gradeLabel).toBe("High risk");
  });

  it("interconnects platform COD share with RTO risk and caps negative-margin products at High risk", () => {
    const amazonBooks = computeProductScore({
      categoryMeta: booksCategory,
      platform: "amazon",
      sellingPriceInclGstPaise: 49900,
      chargeableWeight: {
        actualWeightGrams: 350,
        volumetricWeightGrams: 250,
        chargeableWeightGrams: 350,
        isVolumetric: false,
      },
      shippingSlabWarning: null,
      profitMarginBps: 2500,
      fragility: "low",
      competitionRating: 4,
      demandRating: 4,
    });

    const meeshoBooks = computeProductScore({
      categoryMeta: booksCategory,
      platform: "meesho",
      sellingPriceInclGstPaise: 49900,
      chargeableWeight: {
        actualWeightGrams: 350,
        volumetricWeightGrams: 250,
        chargeableWeightGrams: 350,
        isVolumetric: false,
      },
      shippingSlabWarning: null,
      profitMarginBps: 2500,
      fragility: "low",
      competitionRating: 4,
      demandRating: 4,
    });

    expect(meeshoBooks.totalScore).toBeLessThan(amazonBooks.totalScore);

    const losingProduct = computeProductScore({
      categoryMeta: booksCategory,
      platform: "amazon",
      sellingPriceInclGstPaise: 49900,
      chargeableWeight: {
        actualWeightGrams: 350,
        volumetricWeightGrams: 250,
        chargeableWeightGrams: 350,
        isVolumetric: false,
      },
      shippingSlabWarning: null,
      profitMarginBps: -200,
      fragility: "low",
      competitionRating: 5,
      demandRating: 5,
    });
    expect(losingProduct.gradeLabel).toBe("High risk");
    expect(losingProduct.rank).toBe("F");

    expect(["S", "A"]).toContain(amazonBooks.rank);
  });
});
