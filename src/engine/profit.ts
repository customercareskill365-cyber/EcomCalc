import { computeBreakEvenRoas } from "./breakEvenRoas";
import {
  computeNetGst,
  computePlatformFeeGst,
  computePurchaseGst,
  computeSaleGst,
  computeTcsAndTds,
  resolveCategoryDefaultGstPercent,
} from "./gst";
import {
  computeChargeableWeight,
  findPolyBagPuffWarning,
  findShippingSlabWarning,
  lookupShippingFee,
} from "./shipping";
import type {
  AllPlatformsResult,
  CalcWarning,
  CalculatorInput,
  CategoryMeta,
  ClosingFeeBand,
  CollectionFeeBand,
  CommissionBand,
  MissingFeeItem,
  PackSimulationItem,
  PlatformFeeOverrides,
  PlatformId,
  PlatformProfitResult,
  RateCard,
  TaxConfig,
  WaterfallStep,
} from "./types";

function formatRupeesForWarning(paise: number): string {
  const abs = Math.abs(paise);
  const sign = paise < 0 ? "-" : "";
  if (abs % 100 === 0) {
    return `${sign}₹${Math.round(abs / 100).toLocaleString("en-IN")}`;
  }
  return `${sign}₹${(abs / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function selectCommissionBand(
  bands: CommissionBand[] | undefined,
  pricePaise: number
): CommissionBand | null {
  if (!bands || bands.length === 0) {
    return null;
  }
  const finite = bands
    .filter((b): b is CommissionBand & { maxPricePaise: number } => b.maxPricePaise !== null)
    .sort((a, b) => a.maxPricePaise - b.maxPricePaise);
  for (const band of finite) {
    if (pricePaise <= band.maxPricePaise) {
      return band;
    }
  }
  return bands.find((b) => b.maxPricePaise === null) ?? finite[finite.length - 1] ?? null;
}

function selectClosingBand(
  bands: ClosingFeeBand[] | undefined,
  pricePaise: number
): ClosingFeeBand | null {
  if (!bands || bands.length === 0) {
    return null;
  }
  const finite = bands
    .filter((b): b is ClosingFeeBand & { maxPricePaise: number } => b.maxPricePaise !== null)
    .sort((a, b) => a.maxPricePaise - b.maxPricePaise);
  for (const band of finite) {
    if (pricePaise <= band.maxPricePaise) {
      return band;
    }
  }
  return bands.find((b) => b.maxPricePaise === null) ?? finite[finite.length - 1] ?? null;
}

function selectCollectionBand(
  bands: CollectionFeeBand[] | undefined,
  pricePaise: number
): CollectionFeeBand | null {
  if (!bands || bands.length === 0) {
    return null;
  }
  const finite = bands
    .filter((b): b is CollectionFeeBand & { maxPricePaise: number } => b.maxPricePaise !== null)
    .sort((a, b) => a.maxPricePaise - b.maxPricePaise);
  for (const band of finite) {
    if (pricePaise <= band.maxPricePaise) {
      return band;
    }
  }
  return bands.find((b) => b.maxPricePaise === null) ?? finite[finite.length - 1] ?? null;
}

function computeCollectionFeeForMode(
  bands: CollectionFeeBand[] | undefined,
  pricePaise: number
): { feePaise: number | null; placeholder: boolean } {
  const band = selectCollectionBand(bands, pricePaise);
  if (!band) {
    return { feePaise: null, placeholder: false };
  }
  if (band.rateBps === null && band.fixedPaise === null) {
    return { feePaise: null, placeholder: Boolean(band.placeholder) };
  }
  const percentPart =
    band.rateBps !== null ? Math.round((pricePaise * band.rateBps) / 10000) : 0;
  const fixedPart = band.fixedPaise ?? 0;
  return {
    feePaise: percentPart + fixedPart,
    placeholder: Boolean(band.placeholder),
  };
}

export interface CalculateOptions {
  skipWarnings?: boolean;
}

/**
 * Pure calculation for one marketplace platform.
 * All money values are integer paise; zero hardcoded fee or tax constants.
 */
export function calculatePlatformProfit(
  input: CalculatorInput,
  rateCard: RateCard,
  taxConfig: TaxConfig,
  overrides?: PlatformFeeOverrides,
  categoryMeta?: CategoryMeta,
  options?: CalculateOptions
): PlatformProfitResult {
  const effectiveSellingPricePaise = Math.max(
    0,
    Math.round(input.sellingPriceInclGstPaise) - Math.max(0, Math.round(input.discountPaise))
  );

  const requestedFulfilment =
    input.fulfilmentByPlatform[rateCard.platform] ?? rateCard.defaultFulfilment;
  const fulfilmentModeObj =
    rateCard.fulfilmentModes.find((m) => m.id === requestedFulfilment) ??
    rateCard.fulfilmentModes.find((m) => m.id === rateCard.defaultFulfilment) ??
    rateCard.fulfilmentModes[0];
  const fulfilmentId = fulfilmentModeObj?.id ?? rateCard.defaultFulfilment;
  const fulfilmentLabel = fulfilmentModeObj?.label ?? fulfilmentId;

  const missingFees: MissingFeeItem[] = [];
  let activePlaceholderCount = 0;

  // 1. Sale value excl. GST = price / (1 + gstRate)
  const { saleExclGstPaise, outputGstPaise } = computeSaleGst(
    effectiveSellingPricePaise,
    input.productGstPercent
  );

  // 2. Commission / referral fee
  const categoryBands =
    rateCard.commissionByCategory[input.categoryId] ??
    rateCard.commissionByCategory.default;
  let commissionRateBps: number | null = null;
  let commissionPaise = 0;

  if (
    overrides?.commissionRateBps !== undefined &&
    overrides.commissionRateBps !== null
  ) {
    commissionRateBps = overrides.commissionRateBps;
    commissionPaise = Math.round(
      (effectiveSellingPricePaise * commissionRateBps) / 10000
    );
  } else {
    const band = selectCommissionBand(categoryBands, effectiveSellingPricePaise);
    if (!band || band.rateBps === null) {
      missingFees.push({
        key: "commission",
        label: "Commission / referral fee",
        message: "not set — enter your own fee",
      });
    } else {
      commissionRateBps = band.rateBps;
      commissionPaise = Math.round(
        (effectiveSellingPricePaise * band.rateBps) / 10000
      );
      if (band.placeholder) {
        activePlaceholderCount += 1;
      }
    }
  }

  // 3. Closing / fixed fee
  let closingFeePaise = 0;
  if (
    overrides?.closingFeePaise !== undefined &&
    overrides.closingFeePaise !== null
  ) {
    closingFeePaise = Math.max(0, Math.round(overrides.closingFeePaise));
  } else {
    const closingBands = rateCard.closingFeesByFulfilment[fulfilmentId];
    const band = selectClosingBand(closingBands, effectiveSellingPricePaise);
    if (!band || band.feePaise === null) {
      missingFees.push({
        key: "closingFee",
        label: "Closing / fixed fee",
        message: "not set — enter your own fee",
      });
    } else {
      closingFeePaise = band.feePaise;
      if (band.placeholder) {
        activePlaceholderCount += 1;
      }
    }
  }

  // 4. Collection / payment fee (blended by COD share)
  const codShareBps = Math.min(10000, Math.max(0, Math.round(input.codShareBps)));
  let collectionFeePaise = 0;
  if (
    overrides?.collectionFeePaise !== undefined &&
    overrides.collectionFeePaise !== null
  ) {
    collectionFeePaise = Math.max(0, Math.round(overrides.collectionFeePaise));
  } else {
    const prepaid = computeCollectionFeeForMode(
      rateCard.collectionFees.prepaid,
      effectiveSellingPricePaise
    );
    const cod = computeCollectionFeeForMode(
      rateCard.collectionFees.cod,
      effectiveSellingPricePaise
    );
    if (prepaid.feePaise === null || cod.feePaise === null) {
      missingFees.push({
        key: "collectionFee",
        label: "Collection / payment fee",
        message: "not set — enter your own fee",
      });
    } else {
      collectionFeePaise = Math.round(
        (cod.feePaise * codShareBps + prepaid.feePaise * (10000 - codShareBps)) /
          10000
      );
      if (prepaid.placeholder || cod.placeholder) {
        activePlaceholderCount += 1;
      }
    }
  }

  // 5. Shipping by chargeable weight = max(actual, volumetric L*B*H/divisor)
  const shippingTable = rateCard.shippingByFulfilment[fulfilmentId];
  const volumetricDivisor = shippingTable?.volumetricDivisor ?? 5000;
  const chargeableWeight = computeChargeableWeight(
    input.actualWeightGrams,
    input.lengthCm,
    input.breadthCm,
    input.heightCm,
    volumetricDivisor
  );
  const shippingLookup = lookupShippingFee(
    chargeableWeight.chargeableWeightGrams,
    shippingTable,
    input.shippingZone
  );

  let forwardShippingPaise = 0;
  if (
    overrides?.forwardShippingPaise !== undefined &&
    overrides.forwardShippingPaise !== null
  ) {
    forwardShippingPaise = Math.max(0, Math.round(overrides.forwardShippingPaise));
  } else if (shippingLookup.feePaise === null) {
    missingFees.push({
      key: "forwardShipping",
      label: "Forward shipping",
      message: "not set — enter your own fee",
    });
  } else {
    forwardShippingPaise = shippingLookup.feePaise;
    if (shippingLookup.placeholder) {
      activePlaceholderCount += 1;
    }
  }

  // 6. 18% GST on all platform fees
  const totalPlatformFeesExclGstPaise =
    commissionPaise + closingFeePaise + collectionFeePaise + forwardShippingPaise;
  const platformFeeGstPaise = computePlatformFeeGst(
    totalPlatformFeesExclGstPaise,
    taxConfig.platformFeeGstBps
  );

  // 7. Input tax credit & 8. Net GST payable
  const purchaseGstPercent = input.purchaseGstPercent ?? input.productGstPercent;
  const { purchaseExclGstPaise, purchaseGstPaise } = computePurchaseGst(
    input.buyingCostPaise,
    input.hasPurchaseGstBill,
    purchaseGstPercent
  );
  const {
    inputTaxCreditPaise,
    netGstPayablePaise,
    carriedForwardCreditPaise,
  } = computeNetGst({
    outputGstPaise,
    purchaseGstPaise,
    platformFeeGstPaise,
    gstStatus: input.gstStatus,
  });

  // 9. Expected RTO cost & 10. Expected customer-return cost
  const returnAndRto = rateCard.returnsAndRtoByFulfilment[fulfilmentId];
  const rtoRule = returnAndRto?.rto;
  const customerReturnRule = returnAndRto?.customerReturn;
  const rtoBps = Math.max(0, Math.round(input.rtoBps));
  const customerReturnBps = Math.max(0, Math.round(input.customerReturnBps));

  let rtoReturnShippingPaise = 0;
  if (
    overrides?.rtoReturnShippingPaise !== undefined &&
    overrides.rtoReturnShippingPaise !== null
  ) {
    rtoReturnShippingPaise = Math.max(
      0,
      Math.round(overrides.rtoReturnShippingPaise)
    );
  } else if (
    !rtoRule ||
    (rtoRule.returnShippingFlatPaise === null &&
      rtoRule.returnShippingPercentOfForwardBps === null)
  ) {
    missingFees.push({
      key: "rtoReturnShipping",
      label: "RTO return shipping",
      message: "not set — enter your own fee",
    });
  } else {
    const flatPart = rtoRule.returnShippingFlatPaise ?? 0;
    const pctPart =
      rtoRule.returnShippingPercentOfForwardBps !== null
        ? Math.round(
            (forwardShippingPaise * rtoRule.returnShippingPercentOfForwardBps) /
              10000
          )
        : 0;
    rtoReturnShippingPaise = flatPart + pctPart;
    if (rtoRule.placeholder) {
      activePlaceholderCount += 1;
    }
  }

  let reverseShippingPaise = 0;
  if (
    overrides?.reverseShippingPaise !== undefined &&
    overrides.reverseShippingPaise !== null
  ) {
    reverseShippingPaise = Math.max(0, Math.round(overrides.reverseShippingPaise));
  } else if (
    !customerReturnRule ||
    (customerReturnRule.flatReverseShippingPaise === null &&
      customerReturnRule.reverseShippingPercentOfForwardBps === null)
  ) {
    missingFees.push({
      key: "reverseShipping",
      label: "Customer return reverse shipping",
      message: "not set — enter your own fee",
    });
  } else {
    const flatPart = customerReturnRule.flatReverseShippingPaise ?? 0;
    const pctPart =
      customerReturnRule.reverseShippingPercentOfForwardBps !== null
        ? Math.round(
            (forwardShippingPaise *
              customerReturnRule.reverseShippingPercentOfForwardBps) /
              10000
          )
        : 0;
    reverseShippingPaise = flatPart + pctPart;
    if (customerReturnRule.placeholder) {
      activePlaceholderCount += 1;
    }
  }

  const isGstRegistered = input.gstStatus === "registered";
  const forwardLegForLoss = isGstRegistered
    ? forwardShippingPaise
    : forwardShippingPaise +
      computePlatformFeeGst(forwardShippingPaise, taxConfig.platformFeeGstBps);
  const rtoReturnLegForLoss = isGstRegistered
    ? rtoReturnShippingPaise
    : rtoReturnShippingPaise +
      computePlatformFeeGst(rtoReturnShippingPaise, taxConfig.platformFeeGstBps);
  const reverseLegForLoss = isGstRegistered
    ? reverseShippingPaise
    : reverseShippingPaise +
      computePlatformFeeGst(reverseShippingPaise, taxConfig.platformFeeGstBps);

  const rtoPerOrderLossPaise =
    (rtoRule?.chargeForwardShipping ?? true ? forwardLegForLoss : 0) +
    rtoReturnLegForLoss +
    Math.max(0, Math.round(input.packagingCostPaise)) +
    Math.max(0, Math.round(input.returnDamageAllowancePaise));
  const expectedRtoCostPaise = Math.round((rtoBps * rtoPerOrderLossPaise) / 10000);

  const returnPerOrderLossPaise =
    reverseLegForLoss +
    forwardLegForLoss +
    Math.max(0, Math.round(input.returnDamageAllowancePaise));
  const expectedReturnCostPaise = Math.round(
    (customerReturnBps * returnPerOrderLossPaise) / 10000
  );

  // 11. TCS (0.5% on net taxable) & TDS (0.1% on gross) — held back, recoverable
  const { tcsPaise, tdsPaise, totalHeldBackPaise } = computeTcsAndTds({
    saleExclGstPaise,
    effectiveSellingPricePaise,
    taxConfig,
  });

  const packagingCostPaise = Math.max(0, Math.round(input.packagingCostPaise));
  const buyingCostPaise = Math.max(0, Math.round(input.buyingCostPaise));
  const adSpendPaise = Math.max(0, Math.round(input.adSpendPaise));

  // Cash flow before TCS/TDS advance tax
  const cashBeforeHeldBackPaise =
    effectiveSellingPricePaise -
    buyingCostPaise -
    packagingCostPaise -
    totalPlatformFeesExclGstPaise -
    platformFeeGstPaise -
    netGstPayablePaise -
    expectedRtoCostPaise -
    expectedReturnCostPaise -
    adSpendPaise;

  const cashInBankPaise = cashBeforeHeldBackPaise - totalHeldBackPaise;
  const realProfitPaise = cashBeforeHeldBackPaise + carriedForwardCreditPaise;
  const realProfitBeforeAdsPaise = realProfitPaise + adSpendPaise;
  const profitMarginBps =
    effectiveSellingPricePaise > 0
      ? Math.round((realProfitPaise * 10000) / effectiveSellingPricePaise)
      : 0;

  const breakEven = computeBreakEvenRoas({
    effectiveSellingPricePaise,
    realProfitBeforeAdsPaise,
  });

  // Waterfall from Effective Selling Price down to Real Profit (exact sum reconciliation)
  const productCostForWaterfall = isGstRegistered
    ? purchaseExclGstPaise
    : buyingCostPaise;

  const waterfall: WaterfallStep[] = [
    {
      key: "selling_price",
      label: "Selling price (incl. GST)",
      amountPaise: effectiveSellingPricePaise,
      kind: "start",
    },
    {
      key: "output_gst",
      label: "Output GST",
      amountPaise: outputGstPaise,
      kind: "deduction",
    },
    {
      key: "product_cost",
      label: isGstRegistered ? "Product cost (excl. GST)" : "Product cost",
      amountPaise: productCostForWaterfall,
      kind: "deduction",
    },
    {
      key: "platform_fees",
      label: "Platform & shipping fees",
      amountPaise: totalPlatformFeesExclGstPaise,
      kind: "deduction",
    },
  ];

  if (!isGstRegistered && platformFeeGstPaise > 0) {
    waterfall.push({
      key: "uncredited_fee_gst",
      label: "18% GST on fees (uncredited)",
      amountPaise: platformFeeGstPaise,
      kind: "deduction",
    });
  }

  waterfall.push({
    key: "packaging",
    label: "Packaging",
    amountPaise: packagingCostPaise,
    kind: "deduction",
  });

  waterfall.push({
    key: "rto_returns",
    label: "Expected RTO & returns",
    amountPaise: expectedRtoCostPaise + expectedReturnCostPaise,
    kind: "deduction",
  });

  if (adSpendPaise > 0) {
    waterfall.push({
      key: "ad_spend",
      label: "Ad spend",
      amountPaise: adSpendPaise,
      kind: "deduction",
    });
  }

  waterfall.push({
    key: "real_profit",
    label: "Real profit",
    amountPaise: realProfitPaise,
    kind: "total",
  });

  // Warnings (skip during recursive band-edge probes)
  const warnings: CalcWarning[] = [];
  if (!options?.skipWarnings) {
    // A. Missing fee warnings
    for (const missing of missingFees) {
      warnings.push({
        code: "missing_fee",
        severity: "info",
        title: `${missing.label} is not set`,
        message: `${rateCard.platformName} (${fulfilmentLabel}): ${missing.label} is ${missing.message}.`,
      });
    }

    // B. Price-band edge warning (within ₹150 above any commission or closing fee jump)
    const bandEdges = new Set<number>();
    for (const b of categoryBands ?? []) {
      if (b.maxPricePaise !== null) {
        bandEdges.add(b.maxPricePaise);
      }
    }
    for (const b of rateCard.closingFeesByFulfilment[fulfilmentId] ?? []) {
      if (b.maxPricePaise !== null) {
        bandEdges.add(b.maxPricePaise);
      }
    }

    const sortedEdges = Array.from(bandEdges).sort((a, b) => b - a);
    for (const edgePaise of sortedEdges) {
      if (
        effectiveSellingPricePaise > edgePaise &&
        effectiveSellingPricePaise <= edgePaise + 15000
      ) {
        const atEdgeInput: CalculatorInput = {
          ...input,
          sellingPriceInclGstPaise:
            edgePaise + Math.max(0, Math.round(input.discountPaise)),
        };
        const atEdgeResult = calculatePlatformProfit(
          atEdgeInput,
          rateCard,
          taxConfig,
          overrides,
          categoryMeta,
          { skipWarnings: true }
        );
        if (atEdgeResult.realProfitPaise > realProfitPaise) {
          const diffPaise = atEdgeResult.realProfitPaise - realProfitPaise;
          warnings.push({
            code: "fee_band_edge",
            severity: "warning",
            title: `Price just above ${formatRupeesForWarning(edgePaise)} fee band`,
            message: `On ${rateCard.platformName}, pricing at ${formatRupeesForWarning(edgePaise)} instead of ${formatRupeesForWarning(effectiveSellingPricePaise)} avoids a fee jump and increases real profit by ${formatRupeesForWarning(diffPaise)} per order.`,
            potentialSavingsPaise: diffPaise,
          });
          break;
        }
      }
    }

    // C. Apparel / footwear ₹2,500 GST threshold warning
    if (categoryMeta?.isApparelOrFootwear) {
      const rule = taxConfig.apparelFootwearGstRule;
      if (
        effectiveSellingPricePaise > rule.thresholdInclGstPaise &&
        input.productGstPercent === rule.rateAtOrBelowPercent
      ) {
        warnings.push({
          code: "gst_2500_threshold",
          severity: "warning",
          title: `Apparel/footwear GST threshold (${formatRupeesForWarning(rule.thresholdInclGstPaise)})`,
          message: `Under GST 2.0 (effective ${rule.effectiveFrom}), apparel and footwear priced above ${formatRupeesForWarning(rule.thresholdInclGstPaise)} attract ${rule.rateAbovePercent}% GST instead of ${rule.rateAtOrBelowPercent}%. Update the product GST rate to ${rule.rateAbovePercent}% or price at ${formatRupeesForWarning(rule.thresholdInclGstPaise)} or lower.`,
        });
      } else if (
        effectiveSellingPricePaise > rule.thresholdInclGstPaise &&
        effectiveSellingPricePaise <= rule.warningUpperWindowPaise &&
        input.productGstPercent === rule.rateAbovePercent
      ) {
        const atThresholdInput: CalculatorInput = {
          ...input,
          sellingPriceInclGstPaise:
            rule.thresholdInclGstPaise +
            Math.max(0, Math.round(input.discountPaise)),
          productGstPercent: rule.rateAtOrBelowPercent,
        };
        const atThresholdResult = calculatePlatformProfit(
          atThresholdInput,
          rateCard,
          taxConfig,
          overrides,
          categoryMeta,
          { skipWarnings: true }
        );
        const profitDiff = atThresholdResult.realProfitPaise - realProfitPaise;
        warnings.push({
          code: "gst_2500_threshold",
          severity: "warning",
          title: `Just above ₹2,500 GST jump (5% → 18%)`,
          message:
            profitDiff > 0
              ? `Apparel/footwear above ${formatRupeesForWarning(rule.thresholdInclGstPaise)} pays ${rule.rateAbovePercent}% GST instead of ${rule.rateAtOrBelowPercent}%. Pricing at ${formatRupeesForWarning(rule.thresholdInclGstPaise)} (5% GST) earns ${formatRupeesForWarning(profitDiff)} more real profit per order.`
              : `Apparel/footwear above ${formatRupeesForWarning(rule.thresholdInclGstPaise)} pays ${rule.rateAbovePercent}% GST instead of ${rule.rateAtOrBelowPercent}%.`,
          potentialSavingsPaise: profitDiff > 0 ? profitDiff : undefined,
        });
      }
    }

    // D. Shipping slab warning (within 100g above a cheaper slab)
    if (
      overrides?.forwardShippingPaise === undefined ||
      overrides.forwardShippingPaise === null
    ) {
      const slabWarn = findShippingSlabWarning(
        chargeableWeight.chargeableWeightGrams,
        shippingTable,
        input.shippingZone,
        100
      );
      if (slabWarn) {
        warnings.push({
          code: "shipping_slab_near",
          severity: "info",
          title: `${slabWarn.gramsToCut} g away from cheaper shipping slab`,
          message: `Cutting ${slabWarn.gramsToCut} g (to ≤${slabWarn.targetSlabGrams} g) drops a shipping slab on ${rateCard.platformName} and saves ${formatRupeesForWarning(slabWarn.savingsPaise)} per order (before GST).`,
          potentialSavingsPaise: slabWarn.savingsPaise,
        });
      }

      const puffWarn = findPolyBagPuffWarning(
        chargeableWeight.chargeableWeightGrams,
        shippingTable,
        input.shippingZone
      );
      if (puffWarn) {
        warnings.push({
          code: "polybag_puff_risk",
          severity: "warning",
          title: `430–500 g poly-bag scanner danger zone (${puffWarn.currentGrams} g)`,
          message: `On ${rateCard.platformName}, a puffed or loose poly bag near 500 g can get scanned into the 1 kg slab (+${formatRupeesForWarning(puffWarn.extraSlabCostPaise)} extra shipping). Fold and tape the poly bag flat and tight.`,
          potentialSavingsPaise: puffWarn.extraSlabCostPaise,
        });
      }
    }
  }

  return {
    platform: rateCard.platform,
    platformName: rateCard.platformName,
    fulfilmentId,
    fulfilmentLabel,
    effectiveFrom: rateCard.effectiveFrom,
    lastVerified: rateCard.lastVerified,
    sourceUrls: rateCard.sourceUrls,
    usingPlaceholderRates: rateCard.placeholder && activePlaceholderCount > 0,
    missingFees,

    effectiveSellingPricePaise,
    saleExclGstPaise,
    outputGstPaise,

    commissionRateBps,
    commissionPaise,
    closingFeePaise,
    collectionFeePaise,
    forwardShippingPaise,
    chargeableWeight,
    shippingSlabMaxGrams: shippingLookup.slabMaxGrams,

    totalPlatformFeesExclGstPaise,
    platformFeeGstPaise,

    purchaseExclGstPaise,
    purchaseGstPaise,
    inputTaxCreditPaise,
    netGstPayablePaise,
    carriedForwardCreditPaise,

    rtoReturnShippingPaise,
    reverseShippingPaise,
    expectedRtoCostPaise,
    expectedReturnCostPaise,

    tcsPaise,
    tdsPaise,
    totalHeldBackPaise,

    cashInBankPaise,
    realProfitPaise,
    realProfitBeforeAdsPaise,
    profitMarginBps,

    breakEven,
    waterfall,
    warnings,
  };
}

/**
 * Calculates profit side by side for Amazon.in, Flipkart, and Meesho,
 * and highlights the platform with the highest real profit per order.
 */
export function calculateAllPlatforms(
  input: CalculatorInput,
  rateCards: Record<PlatformId, RateCard>,
  taxConfig: TaxConfig,
  overridesByPlatform?: Partial<Record<PlatformId, PlatformFeeOverrides>>,
  categoryMeta?: CategoryMeta
): AllPlatformsResult {
  const amazon = calculatePlatformProfit(
    input,
    rateCards.amazon,
    taxConfig,
    overridesByPlatform?.amazon,
    categoryMeta
  );
  const flipkart = calculatePlatformProfit(
    input,
    rateCards.flipkart,
    taxConfig,
    overridesByPlatform?.flipkart,
    categoryMeta
  );
  const meesho = calculatePlatformProfit(
    input,
    rateCards.meesho,
    taxConfig,
    overridesByPlatform?.meesho,
    categoryMeta
  );

  const results: Record<PlatformId, PlatformProfitResult> = {
    amazon,
    flipkart,
    meesho,
  };

  const platforms: PlatformId[] = ["amazon", "flipkart", "meesho"];
  let bestPlatform: PlatformId | null = null;
  let bestProfit = Number.NEGATIVE_INFINITY;

  for (const p of platforms) {
    const res = results[p];
    if (res.realProfitPaise > bestProfit) {
      bestProfit = res.realProfitPaise;
      bestPlatform = p;
    }
  }

  const anyPlaceholderInUse = platforms.some(
    (p) => results[p].usingPlaceholderRates
  );

  return {
    results,
    bestPlatform,
    anyPlaceholderInUse,
  };
}

/**
 * Compares 1 pc vs Pack of 2 vs Pack of 3 sharing one shipping fee.
 * Lightweight packs (e.g. 2x200g or 3x140g) stay under 500g in a Medium poly bag.
 */
export function simulateComboPacks(params: {
  singleUnitInput: CalculatorInput;
  rateCards: Record<PlatformId, RateCard>;
  taxConfig: TaxConfig;
  overridesByPlatform?: Partial<Record<PlatformId, PlatformFeeOverrides>>;
  categoryMeta?: CategoryMeta;
}): PackSimulationItem[] {
  const {
    singleUnitInput,
    rateCards,
    taxConfig,
    overridesByPlatform,
    categoryMeta,
  } = params;

  const packSpecs: Array<{
    packCount: 1 | 2 | 3;
    discountMultiplier: number;
    extraPackPaise: number;
  }> = [
    { packCount: 1, discountMultiplier: 1.0, extraPackPaise: 0 },
    { packCount: 2, discountMultiplier: 0.95, extraPackPaise: 500 },
    { packCount: 3, discountMultiplier: 0.92, extraPackPaise: 1000 },
  ];

  return packSpecs.map(({ packCount, discountMultiplier, extraPackPaise }) => {
    let inputUsed: CalculatorInput;

    if (packCount === 1) {
      inputUsed = singleUnitInput;
    } else {
      const packSellingPricePaise =
        Math.round(
          (singleUnitInput.sellingPriceInclGstPaise *
            packCount *
            discountMultiplier) /
            100
        ) * 100;
      const packDiscountPaise = singleUnitInput.discountPaise * packCount;
      const packWeightGrams = singleUnitInput.actualWeightGrams * packCount;

      // Use Medium (28x22x4 = 493g vol) if <= 500g, otherwise Large (35x28x5 = 980g vol)
      const targetL = packWeightGrams <= 500 ? 28 : 35;
      const targetB = packWeightGrams <= 500 ? 22 : 28;
      const targetH = packWeightGrams <= 500 ? 4 : 5;

      const productGstPercent = categoryMeta
        ? resolveCategoryDefaultGstPercent(
            categoryMeta,
            Math.max(0, packSellingPricePaise - packDiscountPaise),
            taxConfig
          )
        : singleUnitInput.productGstPercent;

      inputUsed = {
        ...singleUnitInput,
        sellingPriceInclGstPaise: packSellingPricePaise,
        discountPaise: packDiscountPaise,
        productGstPercent,
        buyingCostPaise: singleUnitInput.buyingCostPaise * packCount,
        packagingCostPaise: singleUnitInput.packagingCostPaise + extraPackPaise,
        actualWeightGrams: packWeightGrams,
        lengthCm: Math.max(singleUnitInput.lengthCm, targetL),
        breadthCm: Math.max(singleUnitInput.breadthCm, targetB),
        heightCm: Math.max(singleUnitInput.heightCm, targetH),
      };
    }

    const summary = calculateAllPlatforms(
      inputUsed,
      rateCards,
      taxConfig,
      overridesByPlatform,
      categoryMeta
    );
    const bestRes = summary.bestPlatform
      ? summary.results[summary.bestPlatform]
      : summary.results.amazon;
    const chargeable = bestRes.chargeableWeight.chargeableWeightGrams;

    return {
      packCount,
      packSellingPricePaise: bestRes.effectiveSellingPricePaise,
      packWeightGrams: chargeable,
      bestPlatform: summary.bestPlatform,
      bestRealProfitPaise: bestRes.realProfitPaise,
      profitPerUnitPaise: Math.round(bestRes.realProfitPaise / packCount),
      staysUnder500g: chargeable <= 500,
      inputUsed,
    };
  });
}
