import type { CategoryMeta, GstRegistrationStatus, TaxConfig } from "./types";

export interface SaleGstBreakdown {
  saleExclGstPaise: number;
  outputGstPaise: number;
}

export interface PurchaseGstBreakdown {
  purchaseExclGstPaise: number;
  purchaseGstPaise: number;
}

export interface NetGstBreakdown {
  inputTaxCreditPaise: number;
  netGstPayablePaise: number;
  carriedForwardCreditPaise: number;
}

export interface TcsTdsBreakdown {
  tcsPaise: number;
  tdsPaise: number;
  totalHeldBackPaise: number;
}

/**
 * Computes sale value excluding GST and output GST collected from the buyer.
 * Formula: saleExclGst = price / (1 + gstRate)
 */
export function computeSaleGst(
  effectiveSellingPricePaise: number,
  productGstPercent: number
): SaleGstBreakdown {
  if (effectiveSellingPricePaise <= 0) {
    return { saleExclGstPaise: 0, outputGstPaise: 0 };
  }
  if (productGstPercent <= 0) {
    return {
      saleExclGstPaise: effectiveSellingPricePaise,
      outputGstPaise: 0,
    };
  }
  const saleExclGstPaise = Math.round(
    (effectiveSellingPricePaise * 100) / (100 + productGstPercent)
  );
  const outputGstPaise = effectiveSellingPricePaise - saleExclGstPaise;
  return { saleExclGstPaise, outputGstPaise };
}

/**
 * Computes purchase value excluding GST and recoverable GST on the supplier invoice.
 * If the seller does not have a GST purchase bill, input GST on purchase is 0.
 */
export function computePurchaseGst(
  buyingCostPaise: number,
  hasPurchaseGstBill: boolean,
  purchaseGstPercent: number
): PurchaseGstBreakdown {
  if (buyingCostPaise <= 0) {
    return { purchaseExclGstPaise: 0, purchaseGstPaise: 0 };
  }
  if (!hasPurchaseGstBill || purchaseGstPercent <= 0) {
    return {
      purchaseExclGstPaise: buyingCostPaise,
      purchaseGstPaise: 0,
    };
  }
  const purchaseExclGstPaise = Math.round(
    (buyingCostPaise * 100) / (100 + purchaseGstPercent)
  );
  const purchaseGstPaise = buyingCostPaise - purchaseExclGstPaise;
  return { purchaseExclGstPaise, purchaseGstPaise };
}

/**
 * Computes GST on all marketplace and shipping fees using feeGstBps from tax.json.
 */
export function computePlatformFeeGst(
  totalPlatformFeesExclGstPaise: number,
  feeGstBps: number
): number {
  if (totalPlatformFeesExclGstPaise <= 0 || feeGstBps <= 0) {
    return 0;
  }
  return Math.round((totalPlatformFeesExclGstPaise * feeGstBps) / 10000);
}

/**
 * Computes Input Tax Credit (ITC), Net GST Payable (>= 0), and Carried-Forward Credit.
 * Only GST-registered sellers can claim ITC; enrolment-number and unregistered sellers
 * absorb input GST on purchases and platform fees as real costs.
 */
export function computeNetGst(params: {
  outputGstPaise: number;
  purchaseGstPaise: number;
  platformFeeGstPaise: number;
  gstStatus: GstRegistrationStatus;
}): NetGstBreakdown {
  const { outputGstPaise, purchaseGstPaise, platformFeeGstPaise, gstStatus } =
    params;

  if (gstStatus !== "registered") {
    return {
      inputTaxCreditPaise: 0,
      netGstPayablePaise: Math.max(0, outputGstPaise),
      carriedForwardCreditPaise: 0,
    };
  }

  const inputTaxCreditPaise =
    Math.max(0, purchaseGstPaise) + Math.max(0, platformFeeGstPaise);
  const netGstPayablePaise = Math.max(0, outputGstPaise - inputTaxCreditPaise);
  const carriedForwardCreditPaise = Math.max(
    0,
    inputTaxCreditPaise - outputGstPaise
  );

  return {
    inputTaxCreditPaise,
    netGstPayablePaise,
    carriedForwardCreditPaise,
  };
}

/**
 * Computes GST TCS (Sec. 52 CGST) and Income-tax TDS (Sec. 194-O) held back by
 * the marketplace. These amounts are advance tax credits, NOT permanent losses.
 */
export function computeTcsAndTds(params: {
  saleExclGstPaise: number;
  effectiveSellingPricePaise: number;
  taxConfig: TaxConfig;
}): TcsTdsBreakdown {
  const { saleExclGstPaise, effectiveSellingPricePaise, taxConfig } = params;

  const tcsBase =
    taxConfig.tcs.base === "net_taxable"
      ? saleExclGstPaise
      : effectiveSellingPricePaise;
  const tdsBase =
    taxConfig.tds.base === "gross"
      ? effectiveSellingPricePaise
      : saleExclGstPaise;

  const tcsPaise =
    tcsBase > 0 ? Math.round((tcsBase * taxConfig.tcs.rateBps) / 10000) : 0;
  const tdsPaise =
    tdsBase > 0 ? Math.round((tdsBase * taxConfig.tds.rateBps) / 10000) : 0;

  return {
    tcsPaise,
    tdsPaise,
    totalHeldBackPaise: tcsPaise + tdsPaise,
  };
}

/**
 * Resolves the default product GST rate (%) for a category and effective selling price,
 * respecting the ₹2,500 apparel/footwear GST threshold in taxConfig.
 */
export function resolveCategoryDefaultGstPercent(
  categoryMeta: CategoryMeta,
  effectiveSellingPricePaise: number,
  taxConfig: TaxConfig
): number {
  if (categoryMeta.isApparelOrFootwear) {
    const rule = taxConfig.apparelFootwearGstRule;
    return effectiveSellingPricePaise > rule.thresholdInclGstPaise
      ? rule.rateAbovePercent
      : rule.rateAtOrBelowPercent;
  }
  return categoryMeta.defaultGstPercent;
}
