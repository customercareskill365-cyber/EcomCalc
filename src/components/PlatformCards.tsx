"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Award,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
} from "lucide-react";
import type {
  MissingFeeItem,
  PlatformFeeOverrides,
  PlatformId,
  PlatformProfitResult,
} from "@/engine/types";
import {
  formatBpsAsPercent,
  formatINR,
  formatIsoDateShort,
} from "@/lib/format";
import { PLATFORM_ORDER, RATE_CARDS } from "@/lib/rateCards";
import { HelpTip } from "./HelpTip";

interface PlatformCardsProps {
  results: Record<PlatformId, PlatformProfitResult>;
  bestPlatform: PlatformId | null;
  overridesByPlatform: Partial<Record<PlatformId, PlatformFeeOverrides>>;
  onOpenOverride: (platform: PlatformId) => void;
}

function countActiveOverrides(ov?: PlatformFeeOverrides): number {
  if (!ov) return 0;
  return Object.values(ov).filter((v) => v !== undefined && v !== null).length;
}

function getMissingMessage(
  missingFees: MissingFeeItem[],
  key: MissingFeeItem["key"]
): string | null {
  return missingFees.find((m) => m.key === key)?.message ?? null;
}

export function PlatformCards({
  results,
  bestPlatform,
  overridesByPlatform,
  onOpenOverride,
}: PlatformCardsProps) {
  const [expandedMap, setExpandedMap] = useState<Record<PlatformId, boolean>>({
    amazon: true,
    flipkart: true,
    meesho: true,
  });

  const toggleExpand = (platform: PlatformId) => {
    setExpandedMap((prev) => ({ ...prev, [platform]: !prev[platform] }));
  };

  return (
    <section
      aria-label="Side-by-side platform profit results"
      className="grid grid-cols-1 gap-4 lg:grid-cols-3"
    >
      {PLATFORM_ORDER.map((platform) => {
        const res = results[platform];
        const card = RATE_CARDS[platform];
        const isBest = bestPlatform === platform;
        const isExpanded = expandedMap[platform];
        const overrideCount = countActiveOverrides(overridesByPlatform[platform]);
        const profitPositive = res.realProfitPaise >= 0;

        const missingCommission = getMissingMessage(res.missingFees, "commission");
        const missingClosing = getMissingMessage(res.missingFees, "closingFee");
        const missingCollection = getMissingMessage(res.missingFees, "collectionFee");
        const missingShipping = getMissingMessage(res.missingFees, "forwardShipping");
        const missingRtoReturn = getMissingMessage(
          res.missingFees,
          "rtoReturnShipping"
        );
        const missingReverse = getMissingMessage(res.missingFees, "reverseShipping");

        return (
          <article
            key={platform}
            className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition sm:p-5 ${
              isBest
                ? "border-emerald-600 ring-2 ring-emerald-600/20"
                : "border-slate-200"
            }`}
          >
            <div>
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">
                      {res.platformName}
                    </h2>
                    {isBest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        Best profit
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">
                    {res.fulfilmentLabel}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenOverride(platform)}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-teal-50 hover:text-teal-900"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    My actual fee
                    {overrideCount > 0 ? ` (${overrideCount})` : ""}
                  </span>
                </button>
              </div>

              {/* Missing fee alert if any null */}
              {res.missingFees.length > 0 && (
                <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                  <p className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                    Some fees are not set — enter your own fee
                  </p>
                  <p className="mt-0.5 text-amber-900">
                    Missing: {res.missingFees.map((m) => m.label).join(", ")}. Tap{" "}
                    <button
                      type="button"
                      onClick={() => onOpenOverride(platform)}
                      className="font-semibold underline underline-offset-2"
                    >
                      My actual fee
                    </button>{" "}
                    to enter your dashboard number.
                  </p>
                </div>
              )}

              {/* Primary KPIs */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div
                  className={`rounded-xl p-3 ${
                    profitPositive ? "bg-emerald-50" : "bg-red-50"
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-700">
                    Real profit per order
                  </p>
                  <p
                    className={`mt-1 text-2xl font-extrabold tabular-nums ${
                      profitPositive ? "text-emerald-800" : "text-red-800"
                    }`}
                  >
                    {formatINR(res.realProfitPaise)}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                    Margin: {formatBpsAsPercent(res.profitMarginBps)}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-slate-700">
                    Cash in bank per order
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {formatINR(res.cashInBankPaise)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                    After TCS+TDS held back
                  </p>
                </div>
              </div>

              {/* Break-even ROAS & Max Ad Spend */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                <div className="flex items-center">
                  <span className="font-semibold text-slate-700">
                    Break-even ROAS:
                  </span>
                  <span className="ml-1.5 font-bold text-slate-900 tabular-nums">
                    {res.breakEven.breakEvenRoas !== null
                      ? `${res.breakEven.breakEvenRoas}x`
                      : "Unprofitable before ads"}
                  </span>
                  <HelpTip
                    termKey="breakeven_roas"
                    label="Explain Break-even ROAS"
                  />
                </div>
                <div className="font-semibold text-slate-700 tabular-nums">
                  Max ad spend: {formatINR(res.breakEven.maxAdSpendPaise)}
                </div>
              </div>

              {/* Expandable Step-by-Step Ledger */}
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => toggleExpand(platform)}
                  aria-expanded={isExpanded}
                  className="inline-flex min-h-[40px] w-full items-center justify-between rounded-xl px-2 text-xs font-bold uppercase tracking-wide text-slate-600 hover:bg-slate-50"
                >
                  <span>Full calculation breakdown</span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                {isExpanded && (
                  <dl className="mt-2 divide-y divide-slate-100 text-sm">
                    <div className="flex items-center justify-between py-1.5">
                      <dt className="text-slate-600">Sale value excl. GST</dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">
                        {formatINR(res.saleExclGstPaise)}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between py-1.5">
                      <dt className="text-slate-600">
                        Commission
                        {res.commissionRateBps !== null
                          ? ` (${formatBpsAsPercent(res.commissionRateBps)})`
                          : ""}
                      </dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">
                        {missingCommission ? (
                          <span className="text-xs font-bold text-amber-800">
                            {missingCommission}
                          </span>
                        ) : (
                          formatINR(-res.commissionPaise)
                        )}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between py-1.5">
                      <dt className="flex items-center text-slate-600">
                        <span>Closing / fixed fee</span>
                        <HelpTip termKey="closing_fee" label="Explain closing fee" />
                      </dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">
                        {missingClosing ? (
                          <span className="text-xs font-bold text-amber-800">
                            {missingClosing}
                          </span>
                        ) : (
                          formatINR(-res.closingFeePaise)
                        )}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between py-1.5">
                      <dt className="flex items-center text-slate-600">
                        <span>Collection fee</span>
                        <HelpTip
                          termKey="collection_fee"
                          label="Explain collection fee"
                        />
                      </dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">
                        {missingCollection ? (
                          <span className="text-xs font-bold text-amber-800">
                            {missingCollection}
                          </span>
                        ) : (
                          formatINR(-res.collectionFeePaise)
                        )}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between py-1.5">
                      <dt className="text-slate-600">
                        Forward shipping ({res.chargeableWeight.chargeableWeightGrams} g)
                      </dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">
                        {missingShipping ? (
                          <span className="text-xs font-bold text-amber-800">
                            {missingShipping}
                          </span>
                        ) : (
                          formatINR(-res.forwardShippingPaise)
                        )}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between py-1.5">
                      <dt className="text-slate-600">18% GST on platform fees</dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">
                        {formatINR(-res.platformFeeGstPaise)}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between py-1.5">
                      <dt className="flex items-center text-slate-600">
                        <span>Input tax credit</span>
                        <HelpTip termKey="itc" label="Explain input tax credit" />
                      </dt>
                      <dd className="font-semibold text-emerald-800 tabular-nums">
                        {res.inputTaxCreditPaise > 0
                          ? formatINR(res.inputTaxCreditPaise, { showSign: true })
                          : "₹0 (not eligible)"}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between py-1.5">
                      <dt className="text-slate-600">Net GST payable</dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">
                        {formatINR(-res.netGstPayablePaise)}
                      </dd>
                    </div>

                    {res.carriedForwardCreditPaise > 0 && (
                      <div className="flex items-center justify-between bg-emerald-50/60 px-2 py-1.5">
                        <dt className="flex items-center text-xs font-semibold text-emerald-900">
                          <span>Carried-forward GST credit</span>
                          <HelpTip
                            termKey="carried_forward_itc"
                            label="Explain carried-forward GST credit"
                          />
                        </dt>
                        <dd className="text-xs font-bold text-emerald-900 tabular-nums">
                          {formatINR(res.carriedForwardCreditPaise, { showSign: true })}
                        </dd>
                      </div>
                    )}

                    <div className="flex items-center justify-between py-1.5">
                      <dt className="text-slate-600">Product + packaging cost</dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">
                        {formatINR(
                          -(res.purchaseExclGstPaise +
                            (res.purchaseGstPaise > 0 && res.inputTaxCreditPaise === 0
                              ? res.purchaseGstPaise
                              : 0) +
                            (res.waterfall.find((w) => w.key === "packaging")
                              ?.amountPaise ?? 0))
                        )}
                      </dd>
                    </div>

                    <div className="flex items-start justify-between gap-2 py-1.5">
                      <dt className="flex items-center text-slate-600">
                        <span>Expected RTO loss</span>
                        <HelpTip termKey="rto" label="Explain RTO cost" />
                      </dt>
                      <dd className="text-right font-semibold text-slate-900 tabular-nums">
                        <div>{formatINR(-res.expectedRtoCostPaise)}</div>
                        {missingRtoReturn ? (
                          <div className="text-[11px] font-bold text-amber-800">
                            Return leg {missingRtoReturn}
                          </div>
                        ) : null}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between py-1.5">
                      <dt className="flex items-center text-slate-600">
                        <span>Expected customer-return loss</span>
                        <HelpTip
                          termKey="customer_return"
                          label="Explain customer return cost"
                        />
                      </dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">
                        {missingReverse ? (
                          <span className="text-xs font-bold text-amber-800">
                            {missingReverse}
                          </span>
                        ) : (
                          formatINR(-res.expectedReturnCostPaise)
                        )}
                      </dd>
                    </div>

                    {/* TCS + TDS — Held back, recoverable */}
                    <div className="mt-1 rounded-xl bg-sky-50 px-3 py-2">
                      <div className="flex items-center justify-between text-xs font-bold text-sky-950">
                        <span className="flex items-center">
                          TCS (0.5%) + TDS (0.1%)
                          <HelpTip termKey="tcs" label="Explain TCS" />
                          <HelpTip termKey="tds" label="Explain TDS" />
                        </span>
                        <span className="tabular-nums">
                          {formatINR(res.totalHeldBackPaise)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-sky-900">
                        Held back, recoverable in GST / Income Tax returns — NOT a
                        loss. (TCS {formatINR(res.tcsPaise)} + TDS{" "}
                        {formatINR(res.tdsPaise)})
                      </p>
                    </div>

                    {/* Penalties notice */}
                    <div className="pt-2 text-xs text-slate-600">
                      <span className="font-semibold text-slate-700">
                        Late dispatch / cancellation penalties:
                      </span>{" "}
                      {card.penalties.lateDispatchPaise === null
                        ? "not set — enter your own fee"
                        : formatINR(card.penalties.lateDispatchPaise)}
                    </div>
                  </dl>
                )}
              </div>
            </div>

            {/* Card Footer — Rates last checked */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600">
              <span>
                Rates last checked:{" "}
                <strong className="text-slate-800">
                  {formatIsoDateShort(res.lastVerified)}
                </strong>
              </span>
              {res.sourceUrls[0] && (
                <a
                  href={res.sourceUrls[0]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                >
                  Source
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
