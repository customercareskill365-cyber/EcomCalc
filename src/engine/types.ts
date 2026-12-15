export type PlatformId = "amazon" | "flipkart" | "meesho";

export type ShippingZone = "local" | "regional" | "national";

export type GstRegistrationStatus = "registered" | "enrolment" | "unregistered";

export type FragilityLevel = "low" | "medium" | "high";

export interface TaxConfig {
  effectiveFrom: string;
  lastVerified: string;
  sourceUrls: string[];
  gstSlabsPercent: number[];
  platformFeeGstBps: number;
  tcs: {
    rateBps: number;
    base: "net_taxable" | "gross";
    label: string;
    description: string;
  };
  tds: {
    rateBps: number;
    noPanRateBps: number;
    base: "gross" | "net_taxable";
    label: string;
    description: string;
  };
  apparelFootwearGstRule: {
    thresholdInclGstPaise: number;
    rateAtOrBelowPercent: number;
    rateAbovePercent: number;
    warningUpperWindowPaise: number;
    effectiveFrom: string;
    note: string;
  };
  gstRegistrationNote: {
    interStateRequiresGst: boolean;
    intraStateEnrolmentRule: string;
    standardThresholdLakh: number;
    specialStateThresholdLakh: number;
  };
  indianStates: Array<{
    code: string;
    name: string;
    specialCategoryThreshold: boolean;
  }>;
}

export interface FulfilmentModeOption {
  id: string;
  label: string;
  description: string;
}

export interface CommissionBand {
  maxPricePaise: number | null;
  rateBps: number | null;
  placeholder?: boolean;
}

export interface ClosingFeeBand {
  maxPricePaise: number | null;
  feePaise: number | null;
  placeholder?: boolean;
}

export interface CollectionFeeBand {
  maxPricePaise: number | null;
  rateBps: number | null;
  fixedPaise: number | null;
  placeholder?: boolean;
}

export interface ShippingSlab {
  upToGrams: number | null;
  additionalStepGrams?: number;
  ratesPaise: {
    local?: number | null;
    regional?: number | null;
    national?: number | null;
    flat?: number | null;
  };
  placeholder?: boolean;
}

export interface ShippingTable {
  volumetricDivisor: number;
  mode: "zoned" | "flat_national";
  slabs: ShippingSlab[];
}

export interface ReturnRtoRule {
  rto: {
    chargeForwardShipping: boolean;
    returnShippingFlatPaise: number | null;
    returnShippingPercentOfForwardBps: number | null;
    placeholder?: boolean;
  };
  customerReturn: {
    flatReverseShippingPaise: number | null;
    reverseShippingPercentOfForwardBps: number | null;
    placeholder?: boolean;
  };
}

export interface RateCard {
  platform: PlatformId;
  platformName: string;
  effectiveFrom: string;
  lastVerified: string;
  placeholder: boolean;
  placeholderNote?: string;
  sourceUrls: string[];
  fulfilmentModes: FulfilmentModeOption[];
  defaultFulfilment: string;
  commissionByCategory: Record<string, CommissionBand[]>;
  closingFeesByFulfilment: Record<string, ClosingFeeBand[]>;
  collectionFees: {
    prepaid: CollectionFeeBand[];
    cod: CollectionFeeBand[];
  };
  shippingByFulfilment: Record<string, ShippingTable>;
  returnsAndRtoByFulfilment: Record<string, ReturnRtoRule>;
  penalties: {
    lateDispatchPaise: number | null;
    sellerCancellationBps: number | null;
    wrongWeightDisputeNote: string;
    placeholder?: boolean;
  };
}

export interface CategorySource {
  name: string;
  url: string;
}

export interface CategoryMeta {
  id: string;
  label: string;
  defaultGstPercent: number;
  gstRuleNote?: string;
  isApparelOrFootwear: boolean;
  fitSensitive: boolean;
  defaultFragility: FragilityLevel;
  rtoBandPercent: [number, number];
  defaultRtoPercent: number;
  codBandPercent: [number, number];
  defaultCodPercent: number;
  defaultReturnPercent: number;
  platformCodBiasBps?: Partial<Record<PlatformId, number>>;
  sources: CategorySource[];
}

export interface CalculatorInput {
  sellingPriceInclGstPaise: number;
  discountPaise: number;
  productGstPercent: number;
  buyingCostPaise: number;
  hasPurchaseGstBill: boolean;
  purchaseGstPercent?: number;
  packagingCostPaise: number;
  actualWeightGrams: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  categoryId: string;
  sellerStateCode: string;
  shipWithinStateOnly: boolean;
  gstStatus: GstRegistrationStatus;
  rtoBps: number;
  customerReturnBps: number;
  codShareBps: number;
  adSpendPaise: number;
  returnDamageAllowancePaise: number;
  shippingZone: ShippingZone;
  fulfilmentByPlatform: Record<PlatformId, string>;
}

export interface PlatformFeeOverrides {
  commissionRateBps?: number | null;
  closingFeePaise?: number | null;
  collectionFeePaise?: number | null;
  forwardShippingPaise?: number | null;
  rtoReturnShippingPaise?: number | null;
  reverseShippingPaise?: number | null;
}

export interface WaterfallStep {
  key: string;
  label: string;
  amountPaise: number;
  kind: "start" | "deduction" | "total";
}

export interface CalcWarning {
  code:
    | "fee_band_edge"
    | "gst_2500_threshold"
    | "shipping_slab_near"
    | "polybag_puff_risk"
    | "missing_fee";
  severity: "warning" | "info";
  title: string;
  message: string;
  potentialSavingsPaise?: number;
}

export interface MissingFeeItem {
  key:
    | "commission"
    | "closingFee"
    | "collectionFee"
    | "forwardShipping"
    | "rtoReturnShipping"
    | "reverseShipping";
  label: string;
  message: string;
}

export interface ChargeableWeightResult {
  actualWeightGrams: number;
  volumetricWeightGrams: number;
  chargeableWeightGrams: number;
  isVolumetric: boolean;
}

export interface BreakEvenRoasResult {
  maxAdSpendPaise: number;
  breakEvenRoas: number | null;
  breakEvenAcosPercent: number | null;
  isProfitableBeforeAds: boolean;
}

export interface PlatformProfitResult {
  platform: PlatformId;
  platformName: string;
  fulfilmentId: string;
  fulfilmentLabel: string;
  effectiveFrom: string;
  lastVerified: string;
  sourceUrls: string[];
  usingPlaceholderRates: boolean;
  missingFees: MissingFeeItem[];

  effectiveSellingPricePaise: number;
  saleExclGstPaise: number;
  outputGstPaise: number;

  commissionRateBps: number | null;
  commissionPaise: number;
  closingFeePaise: number;
  collectionFeePaise: number;
  forwardShippingPaise: number;
  chargeableWeight: ChargeableWeightResult;
  shippingSlabMaxGrams: number | null;

  totalPlatformFeesExclGstPaise: number;
  platformFeeGstPaise: number;

  purchaseExclGstPaise: number;
  purchaseGstPaise: number;
  inputTaxCreditPaise: number;
  netGstPayablePaise: number;
  carriedForwardCreditPaise: number;

  rtoReturnShippingPaise: number;
  reverseShippingPaise: number;
  expectedRtoCostPaise: number;
  expectedReturnCostPaise: number;

  tcsPaise: number;
  tdsPaise: number;
  totalHeldBackPaise: number;

  cashInBankPaise: number;
  realProfitPaise: number;
  realProfitBeforeAdsPaise: number;
  profitMarginBps: number;

  breakEven: BreakEvenRoasResult;
  waterfall: WaterfallStep[];
  warnings: CalcWarning[];
}

export interface AllPlatformsResult {
  results: Record<PlatformId, PlatformProfitResult>;
  bestPlatform: PlatformId | null;
  anyPlaceholderInUse: boolean;
}

export interface TargetPriceSolution {
  found: boolean;
  platform: PlatformId;
  targetProfitPaise: number;
  recommendedPricePaise: number | null;
  resultAtPrice: PlatformProfitResult | null;
  reason?: string;
}

export interface ProductScoreInput {
  categoryMeta: CategoryMeta;
  platform: PlatformId;
  sellingPriceInclGstPaise: number;
  chargeableWeight: ChargeableWeightResult;
  shippingSlabWarning: {
    gramsToCut: number;
    savingsPaise: number;
    targetSlabGrams: number;
  } | null;
  profitMarginBps: number;
  fragility: FragilityLevel;
  competitionRating: 1 | 2 | 3 | 4 | 5;
  demandRating: 1 | 2 | 3 | 4 | 5;
  expectedRtoBpsOverride?: number | null;
  codShareBpsOverride?: number | null;
}

export interface ProductSubScore {
  key:
    | "rtoRisk"
    | "codDependence"
    | "fragility"
    | "weightAndSize"
    | "marginAfterRto"
    | "competitionAndDemand";
  label: string;
  score: number;
  maxScore: number;
  detail: string;
}

export type ProductRank = "S" | "A" | "B" | "C" | "F";

export interface ProductScoreResult {
  totalScore: number;
  maxScore: 100;
  rank: ProductRank;
  gradeLabel: "Strong fit" | "Moderate risk" | "High risk";
  subScores: ProductSubScore[];
  disclaimer: string;
  sources: CategorySource[];
}

export interface PackSimulationItem {
  packCount: 1 | 2 | 3;
  packSellingPricePaise: number;
  packWeightGrams: number;
  bestPlatform: PlatformId | null;
  bestRealProfitPaise: number;
  profitPerUnitPaise: number;
  staysUnder500g: boolean;
  inputUsed: CalculatorInput;
}
