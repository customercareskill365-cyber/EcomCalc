"use client";

import { useState } from "react";
import { BookmarkPlus, Check, ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import { resolveCategoryDefaultGstPercent } from "@/engine/gst";
import { computeChargeableWeight } from "@/engine/shipping";
import type {
  CalculatorInput,
  FragilityLevel,
  GstRegistrationStatus,
  PlatformId,
  ShippingZone,
} from "@/engine/types";
import { paiseToRupeeNumber, rupeesToPaise } from "@/lib/format";
import {
  CATEGORIES_DATA,
  PLATFORM_ORDER,
  POLY_BAG_PRESETS,
  RATE_CARDS,
  TAX_CONFIG,
  getCategoryById,
  type ProductPreset,
} from "@/lib/rateCards";
import { HelpTip } from "./HelpTip";
import { ProductPresetPicker } from "./ProductPresetPicker";

interface CalculatorFormProps {
  productName: string;
  onProductNameChange: (name: string) => void;
  input: CalculatorInput;
  onInputChange: (next: CalculatorInput) => void;
  onFragilityChange?: (fragility: FragilityLevel) => void;
  onSaveProduct: () => void;
  justSaved: boolean;
}

function PaiseInput({
  id,
  label,
  valuePaise,
  onChangePaise,
  hint,
}: {
  id: string;
  label: string;
  valuePaise: number;
  onChangePaise: (nextPaise: number) => void;
  hint?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [draftText, setDraftText] = useState("");
  const rupeeVal = paiseToRupeeNumber(valuePaise);
  const displayValue = focused ? draftText : String(rupeeVal);

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-800">
        {label}
      </label>
      <div className="relative mt-1">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base font-semibold text-slate-500"
        >
          ₹
        </span>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min="0"
          step="1"
          value={displayValue}
          onFocus={() => {
            setDraftText(rupeeVal === 0 ? "" : String(rupeeVal));
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
            if (draftText.trim() === "") {
              onChangePaise(0);
            }
          }}
          onChange={(e) => {
            const raw = e.target.value;
            setDraftText(raw);
            if (raw.trim() === "") {
              onChangePaise(0);
              return;
            }
            const parsed = Number.parseFloat(raw);
            if (Number.isFinite(parsed) && parsed >= 0) {
              onChangePaise(rupeesToPaise(parsed));
            }
          }}
          className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 text-base font-semibold text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
        />
      </div>
      {hint && <p className="mt-1 text-xs text-slate-600">{hint}</p>}
    </div>
  );
}

export function CalculatorForm({
  productName,
  onProductNameChange,
  input,
  onInputChange,
  onFragilityChange,
  onSaveProduct,
  justSaved,
}: CalculatorFormProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [manualGstOverride, setManualGstOverride] = useState(false);
  const [customDimensionsOpen, setCustomDimensionsOpen] = useState(false);
  const [presetGstNote, setPresetGstNote] = useState<string | null>(null);

  const matchedPolyPreset = POLY_BAG_PRESETS.find(
    (p) =>
      p.lengthCm === input.lengthCm &&
      p.breadthCm === input.breadthCm &&
      p.heightCm === input.heightCm
  );
  const selectedPolySizeId = customDimensionsOpen
    ? "custom"
    : (matchedPolyPreset?.id ?? "custom");

  const categoryMeta = getCategoryById(input.categoryId);
  const effectivePricePaise = Math.max(
    0,
    input.sellingPriceInclGstPaise - Math.max(0, input.discountPaise)
  );
  const autoGstPercent = resolveCategoryDefaultGstPercent(
    categoryMeta,
    effectivePricePaise,
    TAX_CONFIG
  );
  const isUsingAutoGst = input.productGstPercent === autoGstPercent;

  const chargeable = computeChargeableWeight(
    input.actualWeightGrams,
    input.lengthCm,
    input.breadthCm,
    input.heightCm,
    5000
  );

  const updateField = <K extends keyof CalculatorInput>(
    key: K,
    value: CalculatorInput[K]
  ) => {
    const next: CalculatorInput = { ...input, [key]: value };
    if (
      (key === "sellingPriceInclGstPaise" || key === "discountPaise") &&
      !manualGstOverride &&
      categoryMeta.isApparelOrFootwear
    ) {
      const nextEffective = Math.max(
        0,
        next.sellingPriceInclGstPaise - Math.max(0, next.discountPaise)
      );
      next.productGstPercent = resolveCategoryDefaultGstPercent(
        categoryMeta,
        nextEffective,
        TAX_CONFIG
      );
    }
    if (key === "productGstPercent") {
      setPresetGstNote(null);
    }
    onInputChange(next);
  };

  const handleCategoryChange = (nextCategoryId: string) => {
    const nextCat = getCategoryById(nextCategoryId);
    const nextGst = resolveCategoryDefaultGstPercent(
      nextCat,
      effectivePricePaise,
      TAX_CONFIG
    );
    setManualGstOverride(false);
    setPresetGstNote(null);
    onFragilityChange?.(nextCat.defaultFragility);
    onInputChange({
      ...input,
      categoryId: nextCat.id,
      productGstPercent: nextGst,
      rtoBps: nextCat.defaultRtoPercent * 100,
      customerReturnBps: nextCat.defaultReturnPercent * 100,
      codShareBps: nextCat.defaultCodPercent * 100,
    });
  };

  const handlePresetSelect = (preset: ProductPreset) => {
    const cat = getCategoryById(preset.categoryId);
    const bag =
      POLY_BAG_PRESETS.find((b) => b.id === preset.polyBagId) ??
      POLY_BAG_PRESETS[1];
    const catDefaultGst = resolveCategoryDefaultGstPercent(
      cat,
      preset.suggestedSellingPricePaise,
      TAX_CONFIG
    );
    setManualGstOverride(preset.gstPercent !== catDefaultGst);
    setPresetGstNote(preset.gstNote);
    setCustomDimensionsOpen(false);
    onProductNameChange(preset.name);
    onFragilityChange?.(preset.fragility);
    onInputChange({
      ...input,
      categoryId: cat.id,
      productGstPercent: preset.gstPercent,
      sellingPriceInclGstPaise: preset.suggestedSellingPricePaise,
      buyingCostPaise: preset.suggestedBuyingCostPaise,
      actualWeightGrams: preset.typicalUnitWeightGrams,
      lengthCm: bag.lengthCm,
      breadthCm: bag.breadthCm,
      heightCm: bag.heightCm,
      rtoBps: cat.defaultRtoPercent * 100,
      customerReturnBps: cat.defaultReturnPercent * 100,
      codShareBps: cat.defaultCodPercent * 100,
    });
  };

  const updateFulfilment = (platform: PlatformId, modeId: string) => {
    onInputChange({
      ...input,
      fulfilmentByPlatform: {
        ...input.fulfilmentByPlatform,
        [platform]: modeId,
      },
    });
  };

  return (
    <section
      aria-label="Product and cost inputs"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      {/* Searchable 48-item quick-fill preset picker */}
      <ProductPresetPicker onSelectPreset={handlePresetSelect} />

      {/* Top Product Name & Save row */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="product-name"
            className="block text-sm font-semibold text-slate-800"
          >
            Product name (saved locally on your device)
          </label>
          <input
            id="product-name"
            type="text"
            placeholder="e.g. Cotton Printed Kurti"
            value={productName}
            onChange={(e) => onProductNameChange(e.target.value)}
            className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
        </div>
        <button
          type="button"
          onClick={onSaveProduct}
          className={`inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            justSaved
              ? "bg-emerald-700 text-white"
              : "bg-teal-700 text-white hover:bg-teal-800"
          }`}
        >
          {justSaved ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              Saved on device
            </>
          ) : (
            <>
              <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
              Save to Compare
            </>
          )}
        </button>
      </div>

      {/* Simple Mode Grid */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <PaiseInput
          id="selling-price"
          label="Selling price (incl. GST)"
          valuePaise={input.sellingPriceInclGstPaise}
          onChangePaise={(val) => updateField("sellingPriceInclGstPaise", val)}
          hint="What the customer sees on the listing."
        />

        <div>
          <label
            htmlFor="product-gst"
            className="block text-sm font-semibold text-slate-800"
          >
            Product GST rate (%)
          </label>
          <select
            id="product-gst"
            value={input.productGstPercent}
            onChange={(e) => {
              const chosen = Number.parseInt(e.target.value, 10);
              setManualGstOverride(chosen !== autoGstPercent);
              updateField("productGstPercent", chosen);
            }}
            className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900 focus:border-teal-700 focus:outline-none"
          >
            {TAX_CONFIG.gstSlabsPercent.map((slab) => (
              <option key={slab} value={slab}>
                {slab}% GST
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-600">
            {presetGstNote ? (
              <span className="font-semibold text-teal-800">
                {presetGstNote}
              </span>
            ) : isUsingAutoGst ? (
              <>
                <span className="font-semibold text-teal-800">
                  Auto-selected {autoGstPercent}% for {categoryMeta.label}.
                </span>{" "}
                {categoryMeta.gstRuleNote ?? "Check your supplier's GST bill or HSN code."}
              </>
            ) : (
              <>
                Custom GST ({input.productGstPercent}%). Typical default for{" "}
                {categoryMeta.label} is {autoGstPercent}%.{" "}
                <button
                  type="button"
                  onClick={() => {
                    setManualGstOverride(false);
                    updateField("productGstPercent", autoGstPercent);
                  }}
                  className="font-semibold text-teal-700 underline underline-offset-2"
                >
                  Reset
                </button>
              </>
            )}
          </p>
        </div>

        <div>
          <label
            htmlFor="category"
            className="block text-sm font-semibold text-slate-800"
          >
            Product category
          </label>
          <select
            id="category"
            value={input.categoryId}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-teal-700 focus:outline-none"
          >
            {CATEGORIES_DATA.categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-600">
            Sets category commission &amp; avg RTO ({categoryMeta.rtoBandPercent[0]}–
            {categoryMeta.rtoBandPercent[1]}%).
          </p>
        </div>

        <div>
          <PaiseInput
            id="buying-cost"
            label="Buying cost (from supplier)"
            valuePaise={input.buyingCostPaise}
            onChangePaise={(val) => updateField("buyingCostPaise", val)}
          />
          <label className="mt-2 inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={input.hasPurchaseGstBill}
              onChange={(e) =>
                updateField("hasPurchaseGstBill", e.target.checked)
              }
              className="h-5 w-5 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
            />
            <span>I have a GST bill for this purchase</span>
          </label>
        </div>

        <PaiseInput
          id="packaging-cost"
          label="Packaging cost per order"
          valuePaise={input.packagingCostPaise}
          onChangePaise={(val) => updateField("packagingCostPaise", val)}
          hint="Poly bag, box, tape, label (lost on RTO)."
        />

        <div>
          <div className="flex items-center">
            <label
              htmlFor="gst-status"
              className="text-sm font-semibold text-slate-800"
            >
              Your GST status
            </label>
            <HelpTip termKey="itc" label="Explain Input Tax Credit and GST status" />
          </div>
          <select
            id="gst-status"
            value={input.gstStatus}
            onChange={(e) =>
              updateField("gstStatus", e.target.value as GstRegistrationStatus)
            }
            className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-teal-700 focus:outline-none"
          >
            <option value="registered">GST registered (claims ITC)</option>
            <option value="enrolment">
              GST enrolment number (same state, no ITC)
            </option>
            <option value="unregistered">Not registered (no ITC)</option>
          </select>
          <p className="mt-1 flex items-center text-xs text-slate-600">
            <span>Only registered sellers recover 18% GST on fees.</span>
            <HelpTip termKey="gst_enrolment" label="Explain GST enrolment number" />
          </p>
        </div>
      </div>

      {/* Weight, Dimensions & State Row */}
      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="actual-weight"
            className="block text-sm font-semibold text-slate-800"
          >
            Packed weight (grams)
          </label>
          <input
            id="actual-weight"
            type="number"
            inputMode="numeric"
            min="1"
            step="10"
            value={input.actualWeightGrams || ""}
            onChange={(e) =>
              updateField(
                "actualWeightGrams",
                Math.max(0, Number.parseInt(e.target.value || "0", 10))
              )
            }
            className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <div className="flex items-center">
            <span className="text-sm font-semibold text-slate-800">
              Poly bag size (tap one)
            </span>
            <HelpTip
              termKey="chargeable_weight"
              label="Explain volumetric and chargeable weight"
            />
          </div>
          <div
            role="radiogroup"
            aria-label="Poly bag size"
            className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-5"
          >
            {POLY_BAG_PRESETS.map((preset, idx) => {
              const active = selectedPolySizeId === preset.id;
              const iconScale = 18 + idx * 3;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setCustomDimensionsOpen(false);
                    onInputChange({
                      ...input,
                      lengthCm: preset.lengthCm,
                      breadthCm: preset.breadthCm,
                      heightCm: preset.heightCm,
                    });
                  }}
                  className={`flex flex-col items-start justify-between rounded-xl border p-2.5 text-left transition ${
                    active
                      ? "border-teal-700 bg-teal-50/90 shadow-[3px_3px_0px_#0f766e]"
                      : "border-slate-300 bg-white hover:border-teal-600 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-slate-900">
                      {preset.shortName}
                    </span>
                    <svg
                      width={iconScale}
                      height={iconScale}
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                      className={active ? "text-teal-700" : "text-slate-500"}
                    >
                      <path
                        d="M5 7h14l-1.2 13H6.2L5 7Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        fill="currentColor"
                        fillOpacity="0.12"
                      />
                      <path
                        d="M5 7l2-3h10l2 3"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <p className="mt-1 text-[10px] leading-tight text-slate-600">
                    {preset.examples}
                  </p>
                  <p className="mt-1 text-[10px] font-bold text-teal-800 tabular-nums">
                    ~{preset.volumetricGrams} g vol
                  </p>
                </button>
              );
            })}

            <button
              type="button"
              role="radio"
              aria-checked={selectedPolySizeId === "custom"}
              onClick={() => setCustomDimensionsOpen(true)}
              className={`col-span-2 flex flex-col items-start justify-between rounded-xl border p-2.5 text-left transition sm:col-span-1 ${
                selectedPolySizeId === "custom"
                  ? "border-teal-700 bg-teal-50/90 shadow-[3px_3px_0px_#0f766e]"
                  : "border-slate-300 bg-white hover:border-teal-600 hover:bg-slate-50"
              }`}
            >
              <span className="text-xs font-extrabold text-slate-900">
                Custom
              </span>
              <p className="mt-1 text-[10px] leading-tight text-slate-600">
                Enter exact L × B × H cm
              </p>
              <p className="mt-1 text-[10px] font-bold text-slate-700">
                Box / other
              </p>
            </button>
          </div>

          {selectedPolySizeId === "custom" && (
            <div className="mt-2 grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="dim-l" className="sr-only">
                  Length in cm
                </label>
                <input
                  id="dim-l"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  placeholder="L cm"
                  value={input.lengthCm || ""}
                  onChange={(e) =>
                    updateField(
                      "lengthCm",
                      Math.max(0, Number.parseFloat(e.target.value || "0"))
                    )
                  }
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none sm:min-h-[44px] sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="dim-b" className="sr-only">
                  Breadth in cm
                </label>
                <input
                  id="dim-b"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  placeholder="B cm"
                  value={input.breadthCm || ""}
                  onChange={(e) =>
                    updateField(
                      "breadthCm",
                      Math.max(0, Number.parseFloat(e.target.value || "0"))
                    )
                  }
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none sm:min-h-[44px] sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="dim-h" className="sr-only">
                  Height in cm
                </label>
                <input
                  id="dim-h"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  placeholder="H cm"
                  value={input.heightCm || ""}
                  onChange={(e) =>
                    updateField(
                      "heightCm",
                      Math.max(0, Number.parseFloat(e.target.value || "0"))
                    )
                  }
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none sm:min-h-[44px] sm:text-sm"
                />
              </div>
            </div>
          )}

          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {input.lengthCm}×{input.breadthCm}×{input.heightCm} cm (volumetric{" "}
            {chargeable.volumetricWeightGrams.toLocaleString("en-IN")} g) →{" "}
            <span
              className={`font-semibold ${
                chargeable.isVolumetric ? "text-orange-700" : "text-slate-900"
              }`}
            >
              Chargeable: {chargeable.chargeableWeightGrams.toLocaleString("en-IN")} g
              {chargeable.isVolumetric ? " (volumetric beats actual)" : " (actual)"}
            </span>
          </p>
        </div>

        <div>
          <label
            htmlFor="seller-state"
            className="block text-sm font-semibold text-slate-800"
          >
            Seller state
          </label>
          <select
            id="seller-state"
            value={input.sellerStateCode}
            onChange={(e) => updateField("sellerStateCode", e.target.value)}
            className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-teal-700 focus:outline-none"
          >
            {TAX_CONFIG.indianStates.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name}
              </option>
            ))}
          </select>
          <label className="mt-2 inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={input.shipWithinStateOnly}
              onChange={(e) =>
                updateField("shipWithinStateOnly", e.target.checked)
              }
              className="h-5 w-5 rounded border-slate-300 text-teal-700"
            />
            <span>Ship within my state only</span>
          </label>
        </div>
      </div>

      {/* Advanced Mode Toggle */}
      <div className="mt-4 border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => setAdvancedOpen((prev) => !prev)}
          aria-expanded={advancedOpen}
          className="inline-flex min-h-[44px] w-full items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-100"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Advanced mode: RTO %, returns, COD share, ads, zone &amp; fulfilment
          </span>
          {advancedOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-600" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-600" aria-hidden="true" />
          )}
        </button>

        {advancedOpen && (
          <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="flex items-center">
                  <label
                    htmlFor="rto-pct"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Expected RTO (%)
                  </label>
                  <HelpTip termKey="rto" label="Explain RTO" />
                </div>
                <input
                  id="rto-pct"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="100"
                  step="1"
                  value={input.rtoBps / 100}
                  onChange={(e) => {
                    const num = Number.parseFloat(e.target.value || "0");
                    if (Number.isFinite(num)) {
                      updateField("rtoBps", Math.min(10000, Math.max(0, Math.round(num * 100))));
                    }
                  }}
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900 tabular-nums"
                />
                <p className="mt-1 text-xs text-slate-600">
                  Category avg: {categoryMeta.rtoBandPercent[0]}–{categoryMeta.rtoBandPercent[1]}%
                </p>
              </div>

              <div>
                <div className="flex items-center">
                  <label
                    htmlFor="return-pct"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Customer returns (%)
                  </label>
                  <HelpTip termKey="customer_return" label="Explain customer return" />
                </div>
                <input
                  id="return-pct"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="100"
                  step="1"
                  value={input.customerReturnBps / 100}
                  onChange={(e) => {
                    const num = Number.parseFloat(e.target.value || "0");
                    if (Number.isFinite(num)) {
                      updateField(
                        "customerReturnBps",
                        Math.min(10000, Math.max(0, Math.round(num * 100)))
                      );
                    }
                  }}
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="cod-pct"
                  className="block text-sm font-semibold text-slate-800"
                >
                  COD order share (%)
                </label>
                <input
                  id="cod-pct"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="100"
                  step="5"
                  value={input.codShareBps / 100}
                  onChange={(e) => {
                    const num = Number.parseFloat(e.target.value || "0");
                    if (Number.isFinite(num)) {
                      updateField(
                        "codShareBps",
                        Math.min(10000, Math.max(0, Math.round(num * 100)))
                      );
                    }
                  }}
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="shipping-zone"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Shipping zone
                </label>
                <select
                  id="shipping-zone"
                  value={input.shippingZone}
                  onChange={(e) =>
                    updateField("shippingZone", e.target.value as ShippingZone)
                  }
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900"
                >
                  <option value="local">Local (same city)</option>
                  <option value="regional">Regional (nearby states)</option>
                  <option value="national">National (rest of India)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <PaiseInput
                id="ad-spend"
                label="Ad spend per order"
                valuePaise={input.adSpendPaise}
                onChangePaise={(val) => updateField("adSpendPaise", val)}
              />
              <PaiseInput
                id="discount-amt"
                label="Seller coupon / discount"
                valuePaise={input.discountPaise}
                onChangePaise={(val) => updateField("discountPaise", val)}
              />
              <PaiseInput
                id="damage-allowance"
                label="Return damage allowance"
                valuePaise={input.returnDamageAllowancePaise}
                onChangePaise={(val) => updateField("returnDamageAllowancePaise", val)}
                hint="Avg repair/loss per returned unit."
              />
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-3">
              {PLATFORM_ORDER.map((platform) => {
                const card = RATE_CARDS[platform];
                const selectedMode =
                  input.fulfilmentByPlatform[platform] ?? card.defaultFulfilment;
                return (
                  <div key={platform}>
                    <label
                      htmlFor={`fulfilment-${platform}`}
                      className="block text-sm font-semibold text-slate-800"
                    >
                      {card.platformName} fulfilment
                    </label>
                    <select
                      id={`fulfilment-${platform}`}
                      value={selectedMode}
                      onChange={(e) => updateFulfilment(platform, e.target.value)}
                      className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 sm:min-h-[44px] sm:text-sm"
                    >
                      {card.fulfilmentModes.map((mode) => (
                        <option key={mode.id} value={mode.id}>
                          {mode.label}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
