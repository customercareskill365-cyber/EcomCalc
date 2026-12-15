import type { CalculatorInput, FragilityLevel, PlatformFeeOverrides, PlatformId } from "@/engine/types";
import { getCategoryById } from "./rateCards";

export interface DraftCalculatorState {
  productName: string;
  input: CalculatorInput;
  overridesByPlatform: Partial<Record<PlatformId, PlatformFeeOverrides>>;
  fragility: FragilityLevel;
  competitionRating: 1 | 2 | 3 | 4 | 5;
  demandRating: 1 | 2 | 3 | 4 | 5;
}

export function createDefaultCalculatorInput(categoryId = "apparel_kurti"): CalculatorInput {
  const cat = getCategoryById(categoryId);
  return {
    sellingPriceInclGstPaise: 49900,
    discountPaise: 0,
    productGstPercent: cat.defaultGstPercent,
    buyingCostPaise: 20000,
    hasPurchaseGstBill: true,
    packagingCostPaise: 2000,
    actualWeightGrams: 400,
    lengthCm: 20,
    breadthCm: 15,
    heightCm: 5,
    categoryId: cat.id,
    sellerStateCode: "MH",
    shipWithinStateOnly: false,
    gstStatus: "registered",
    rtoBps: cat.defaultRtoPercent * 100,
    customerReturnBps: cat.defaultReturnPercent * 100,
    codShareBps: cat.defaultCodPercent * 100,
    adSpendPaise: 0,
    returnDamageAllowancePaise: 0,
    shippingZone: "national",
    fulfilmentByPlatform: {
      amazon: "easy_ship",
      flipkart: "standard",
      meesho: "standard",
    },
  };
}

export function createDefaultDraftState(): DraftCalculatorState {
  const cat = getCategoryById("apparel_kurti");
  return {
    productName: "Cotton Printed Kurti",
    input: createDefaultCalculatorInput(cat.id),
    overridesByPlatform: {},
    fragility: cat.defaultFragility,
    competitionRating: 3,
    demandRating: 4,
  };
}

export interface GlossaryTerm {
  id: string;
  term: string;
  shortTitle: string;
  plainEnglish: string;
  example?: string;
}

export const GLOSSARY_TERMS: Record<string, GlossaryTerm> = {
  tcs: {
    id: "tcs",
    term: "TCS (GST Tax Collected at Source)",
    shortTitle: "0.5% held for your GST portal",
    plainEnglish:
      "Amazon, Flipkart, and Meesho deduct 0.5% of your net taxable sale value and deposit it to your GST Electronic Cash Ledger. It is NOT a fee — you use it to pay GST or claim a refund.",
    example: "On ₹475.24 sale excl. GST, TCS held back is ₹2.38.",
  },
  tds: {
    id: "tds",
    term: "TDS (Income Tax Sec. 194-O)",
    shortTitle: "0.1% advance income tax",
    plainEnglish:
      "Platforms deduct 0.1% of the gross sale amount (5% if you do not have PAN/Aadhaar linked) and deposit it against your PAN. You claim it back when filing your Income Tax Return.",
    example: "On a ₹499 order, TDS held back is ₹0.50.",
  },
  rto: {
    id: "rto",
    term: "RTO (Return to Origin)",
    shortTitle: "Undelivered parcel coming back",
    plainEnglish:
      "When a buyer refuses delivery (very common on Cash on Delivery), refuses OTP, or enters a bad address, the parcel returns before delivery. You lose forward shipping, packaging, and sometimes return shipping.",
    example: "At 25% RTO, 1 in every 4 shipped orders fails to deliver.",
  },
  customer_return: {
    id: "customer_return",
    term: "Customer Return (CIR)",
    shortTitle: "Delivered, then returned by buyer",
    plainEnglish:
      "The buyer accepted delivery and later requested a return (wrong size, color mismatch, or damaged). Reverse shipping is usually much costlier than forward shipping.",
  },
  itc: {
    id: "itc",
    term: "Input Tax Credit (ITC)",
    shortTitle: "GST you already paid that lowers your tax bill",
    plainEnglish:
      "If you are GST-registered, GST on your supplier purchase bill and the 18% GST on marketplace/shipping fees reduce the output GST you pay the government. If you are unregistered or on an enrolment number, you cannot claim ITC — those GST amounts become costs.",
  },
  carried_forward_itc: {
    id: "carried_forward_itc",
    term: "Carried-Forward GST Credit",
    shortTitle: "Extra input GST credit saved for next order",
    plainEnglish:
      "When GST paid on your purchase + marketplace fees is higher than the output GST you collected (common on 0% or 5% GST products), your net GST payable for this order is ₹0 and the extra credit stays in your GST ledger to offset future tax.",
  },
  gst_enrolment: {
    id: "gst_enrolment",
    term: "GST Enrolment Number vs GST Registration",
    shortTitle: "Sell within your own state only (under ₹40L/₹20L)",
    plainEnglish:
      "If you sell across states online, regular GST registration is required from your first order. If you sell ONLY within your own state and turnover is under ₹40 lakh (₹20 lakh in special states), Notification 34/2023-CT lets you use a GST enrolment number on supporting platforms (no ITC can be claimed).",
  },
  chargeable_weight: {
    id: "chargeable_weight",
    term: "Chargeable & Volumetric Weight",
    shortTitle: "Courier charges the higher of actual or box size weight",
    plainEnglish:
      "Couriers measure both scale weight and box volume: (Length × Breadth × Height in cm) ÷ 5000 in kg. Whichever is higher decides your shipping slab. Bulky lightweight boxes cost extra.",
  },
  closing_fee: {
    id: "closing_fee",
    term: "Closing / Fixed Fee",
    shortTitle: "Per-order flat fee by selling price band",
    plainEnglish:
      "A fixed rupee fee charged per unit sold (mainly on Amazon.in and Flipkart) that jumps at specific selling-price brackets such as ₹250, ₹500, and ₹1,000.",
  },
  collection_fee: {
    id: "collection_fee",
    term: "Collection / Payment Fee",
    shortTitle: "Payment handling fee (Prepaid vs COD)",
    plainEnglish:
      "Fee for collecting buyer payment via UPI/cards (prepaid) or cash at the door (COD). Some platforms charge higher fees for COD orders.",
  },
  breakeven_roas: {
    id: "breakeven_roas",
    term: "Break-even ROAS & Max Ad Spend",
    shortTitle: "Minimum return on ads before losing money",
    plainEnglish:
      "Break-even ROAS = Selling price ÷ Profit before ads. If your product sells for ₹499 and earns ₹181 profit before ads, break-even ROAS is 2.76. Any ad campaign below 2.76 ROAS loses money on each order.",
  },
};
