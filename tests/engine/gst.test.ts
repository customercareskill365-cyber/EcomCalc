import { describe, expect, it } from "vitest";
import categoriesJson from "@/data/categories.json";
import taxJson from "@/data/tax.json";
import {
  computeNetGst,
  computePlatformFeeGst,
  computePurchaseGst,
  computeSaleGst,
  computeTcsAndTds,
  resolveCategoryDefaultGstPercent,
} from "@/engine/gst";
import type { CategoryMeta, TaxConfig } from "@/engine/types";

const taxConfig = taxJson as TaxConfig;
const categories = categoriesJson.categories as CategoryMeta[];

describe("gst.ts", () => {
  it("splits sale value and output GST across 0%, 5%, 18%, and 40% slabs", () => {
    expect(computeSaleGst(49900, 5)).toEqual({
      saleExclGstPaise: 47524,
      outputGstPaise: 2376,
    });
    expect(computeSaleGst(118000, 18)).toEqual({
      saleExclGstPaise: 100000,
      outputGstPaise: 18000,
    });
    expect(computeSaleGst(50000, 0)).toEqual({
      saleExclGstPaise: 50000,
      outputGstPaise: 0,
    });
    expect(computeSaleGst(140000, 40)).toEqual({
      saleExclGstPaise: 100000,
      outputGstPaise: 40000,
    });
  });

  it("extracts purchase GST only when seller has a GST purchase bill", () => {
    expect(computePurchaseGst(20000, true, 5)).toEqual({
      purchaseExclGstPaise: 19048,
      purchaseGstPaise: 952,
    });
    expect(computePurchaseGst(20000, false, 5)).toEqual({
      purchaseExclGstPaise: 20000,
      purchaseGstPaise: 0,
    });
  });

  it("computes 18% GST on platform fees", () => {
    expect(computePlatformFeeGst(6000, taxConfig.platformFeeGstBps)).toBe(1080);
  });

  it("applies ITC only for GST-registered sellers and tracks carried-forward credit separately", () => {
    const registered = computeNetGst({
      outputGstPaise: 2376,
      purchaseGstPaise: 952,
      platformFeeGstPaise: 1080,
      gstStatus: "registered",
    });
    expect(registered).toEqual({
      inputTaxCreditPaise: 2032,
      netGstPayablePaise: 344,
      carriedForwardCreditPaise: 0,
    });

    const excessCredit = computeNetGst({
      outputGstPaise: 1500,
      purchaseGstPaise: 1200,
      platformFeeGstPaise: 1080,
      gstStatus: "registered",
    });
    expect(excessCredit.netGstPayablePaise).toBe(0);
    expect(excessCredit.carriedForwardCreditPaise).toBe(780);

    const unregistered = computeNetGst({
      outputGstPaise: 2376,
      purchaseGstPaise: 952,
      platformFeeGstPaise: 1080,
      gstStatus: "unregistered",
    });
    expect(unregistered).toEqual({
      inputTaxCreditPaise: 0,
      netGstPayablePaise: 2376,
      carriedForwardCreditPaise: 0,
    });

    const enrolment = computeNetGst({
      outputGstPaise: 2376,
      purchaseGstPaise: 952,
      platformFeeGstPaise: 1080,
      gstStatus: "enrolment",
    });
    expect(enrolment).toEqual({
      inputTaxCreditPaise: 0,
      netGstPayablePaise: 2376,
      carriedForwardCreditPaise: 0,
    });
  });

  it("computes TCS 0.5% on net taxable value and TDS 0.1% on gross value", () => {
    const tcsTds = computeTcsAndTds({
      saleExclGstPaise: 47524,
      effectiveSellingPricePaise: 49900,
      taxConfig,
    });
    expect(tcsTds.tcsPaise).toBe(238);
    expect(tcsTds.tdsPaise).toBe(50);
    expect(tcsTds.totalHeldBackPaise).toBe(288);
  });

  it("resolves default GST % by category and ₹2,500 apparel/footwear threshold", () => {
    const footwear = categories.find((c) => c.id === "footwear")!;
    const kitchen = categories.find((c) => c.id === "home_kitchen")!;
    const jewellery = categories.find((c) => c.id === "jewellery")!;
    const books = categories.find((c) => c.id === "fmcg_books")!;

    expect(resolveCategoryDefaultGstPercent(footwear, 49900, taxConfig)).toBe(5);
    expect(resolveCategoryDefaultGstPercent(footwear, 250000, taxConfig)).toBe(5);
    expect(resolveCategoryDefaultGstPercent(footwear, 250100, taxConfig)).toBe(18);
    expect(resolveCategoryDefaultGstPercent(kitchen, 49900, taxConfig)).toBe(18);
    expect(resolveCategoryDefaultGstPercent(jewellery, 49900, taxConfig)).toBe(3);
    expect(resolveCategoryDefaultGstPercent(books, 49900, taxConfig)).toBe(0);
    expect(computeSaleGst(10300, 3)).toEqual({
      saleExclGstPaise: 10000,
      outputGstPaise: 300,
    });
  });
});
