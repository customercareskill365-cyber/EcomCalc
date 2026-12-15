"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw, X } from "lucide-react";
import type { PlatformFeeOverrides, PlatformId, RateCard } from "@/engine/types";
import { paiseToRupeeNumber, rupeesToPaise } from "@/lib/format";

interface FeeOverrideModalProps {
  platform: PlatformId;
  rateCard: RateCard;
  currentOverrides: PlatformFeeOverrides;
  onSave: (platform: PlatformId, next: PlatformFeeOverrides) => void;
  onClose: () => void;
}

export function FeeOverrideModal({
  platform,
  rateCard,
  currentOverrides,
  onSave,
  onClose,
}: FeeOverrideModalProps) {
  const [commissionPct, setCommissionPct] = useState(
    currentOverrides.commissionRateBps != null
      ? String(currentOverrides.commissionRateBps / 100)
      : ""
  );
  const [closingRupees, setClosingRupees] = useState(
    currentOverrides.closingFeePaise != null
      ? String(paiseToRupeeNumber(currentOverrides.closingFeePaise))
      : ""
  );
  const [collectionRupees, setCollectionRupees] = useState(
    currentOverrides.collectionFeePaise != null
      ? String(paiseToRupeeNumber(currentOverrides.collectionFeePaise))
      : ""
  );
  const [forwardRupees, setForwardRupees] = useState(
    currentOverrides.forwardShippingPaise != null
      ? String(paiseToRupeeNumber(currentOverrides.forwardShippingPaise))
      : ""
  );
  const [rtoReturnRupees, setRtoReturnRupees] = useState(
    currentOverrides.rtoReturnShippingPaise != null
      ? String(paiseToRupeeNumber(currentOverrides.rtoReturnShippingPaise))
      : ""
  );
  const [reverseRupees, setReverseRupees] = useState(
    currentOverrides.reverseShippingPaise != null
      ? String(paiseToRupeeNumber(currentOverrides.reverseShippingPaise))
      : ""
  );

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parseOptPercentBps = (raw: string): number | null => {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const num = Number.parseFloat(trimmed);
      return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) : null;
    };
    const parseOptPaise = (raw: string): number | null => {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const num = Number.parseFloat(trimmed);
      return Number.isFinite(num) && num >= 0 ? rupeesToPaise(num) : null;
    };

    onSave(platform, {
      commissionRateBps: parseOptPercentBps(commissionPct),
      closingFeePaise: parseOptPaise(closingRupees),
      collectionFeePaise: parseOptPaise(collectionRupees),
      forwardShippingPaise: parseOptPaise(forwardRupees),
      rtoReturnShippingPaise: parseOptPaise(rtoReturnRupees),
      reverseShippingPaise: parseOptPaise(reverseRupees),
    });
    onClose();
  };

  const handleResetAll = () => {
    onSave(platform, {});
    onClose();
  };

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="override-modal-title"
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h2
              id="override-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              My actual fees — {rateCard.platformName}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Enter fees directly from your seller dashboard (excl. 18% GST).
              Leave blank to use the rate card file.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fee override modal"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="ov-commission"
              className="block text-sm font-semibold text-slate-800"
            >
              Commission / referral fee (%)
            </label>
            <input
              id="ov-commission"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              placeholder="Leave blank to use rate card"
              value={commissionPct}
              onChange={(e) => setCommissionPct(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ov-closing"
                className="block text-sm font-semibold text-slate-800"
              >
                Closing / fixed fee (₹)
              </label>
              <input
                id="ov-closing"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                placeholder="Rate card"
                value={closingRupees}
                onChange={(e) => setClosingRupees(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ov-collection"
                className="block text-sm font-semibold text-slate-800"
              >
                Collection fee (₹)
              </label>
              <input
                id="ov-collection"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                placeholder="Rate card"
                value={collectionRupees}
                onChange={(e) => setCollectionRupees(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="ov-forward"
              className="block text-sm font-semibold text-slate-800"
            >
              Forward shipping fee (₹ excl. GST)
            </label>
            <input
              id="ov-forward"
              type="number"
              inputMode="decimal"
              step="1"
              min="0"
              placeholder="Leave blank to use rate card slab"
              value={forwardRupees}
              onChange={(e) => setForwardRupees(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ov-rto-return"
                className="block text-sm font-semibold text-slate-800"
              >
                RTO return shipping (₹)
              </label>
              <input
                id="ov-rto-return"
                type="number"
                inputMode="decimal"
                step="1"
                min="0"
                placeholder="Enter ₹0 if free"
                value={rtoReturnRupees}
                onChange={(e) => setRtoReturnRupees(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ov-reverse"
                className="block text-sm font-semibold text-slate-800"
              >
                Customer return shipping (₹)
              </label>
              <input
                id="ov-reverse"
                type="number"
                inputMode="decimal"
                step="1"
                min="0"
                placeholder="Rate card"
                value={reverseRupees}
                onChange={(e) => setReverseRupees(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset to rate card
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Apply fees
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
