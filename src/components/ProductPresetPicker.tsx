"use client";

import { useMemo, useState } from "react";
import { Search, Sparkles, X } from "lucide-react";
import { formatINR } from "@/lib/format";
import { PRODUCT_PRESETS, type ProductPreset } from "@/lib/rateCards";

interface ProductPresetPickerProps {
  onSelectPreset: (preset: ProductPreset) => void;
}

const FEATURED_IDS = [
  "pasta_packet",
  "cotton_kurti",
  "imitation_necklace_set",
  "printed_book",
  "handmade_soap_pack",
  "manual_veg_chopper",
  "type_c_fast_cable",
] as const;

export function ProductPresetPicker({
  onSelectPreset,
}: ProductPresetPickerProps) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const featuredPresets = useMemo(
    () =>
      FEATURED_IDS.map((id) => PRODUCT_PRESETS.find((p) => p.id === id)).filter(
        (p): p is ProductPreset => Boolean(p)
      ),
    []
  );

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return PRODUCT_PRESETS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.keywords.some((kw) => kw.toLowerCase().includes(q))
    ).slice(0, 8);
  }, [query]);

  const activePreset = useMemo(
    () => PRODUCT_PRESETS.find((p) => p.id === selectedId) ?? null,
    [selectedId]
  );

  const handlePick = (preset: ProductPreset) => {
    setSelectedId(preset.id);
    setQuery("");
    onSelectPreset(preset);
  };

  return (
    <div className="mb-4 rounded-xl border border-teal-200 bg-teal-50/75 p-3.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold text-teal-950">
          <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <span>Quick-fill from 48 starter products (auto-sets exact GST %, weight &amp; poly bag)</span>
        </div>
        {activePreset && (
          <span className="text-[11px] font-semibold text-teal-800">
            Loaded: {activePreset.name} ({activePreset.gstPercent}% GST)
          </span>
        )}
      </div>

      {/* Search bar */}
      <div className="relative mt-2.5">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        />
        <input
          id="preset-search"
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search exact item: pasta, kurti, soap, serum, book, necklace, cable..."
          aria-label="Search 48 starter product presets"
          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-9 pr-9 text-base text-slate-900 placeholder:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear item search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Matching dropdown list */}
      {query.trim() !== "" && (
        <div
          role="region"
          aria-label="Matching starter products"
          className="mt-2 max-h-60 divide-y divide-slate-100 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          {matches.length === 0 ? (
            <p className="px-3 py-3 text-xs text-slate-600">
              No exact preset found for &ldquo;{query}&rdquo; — choose the
              closest category below and enter your supplier bill&apos;s GST %.
            </p>
          ) : (
            matches.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePick(preset)}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs hover:bg-teal-50"
              >
                <div>
                  <p className="font-bold text-slate-900">{preset.name}</p>
                  <p className="text-[11px] text-slate-600">{preset.gstNote}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                  <span className="rounded-md bg-teal-100 px-2 py-0.5 font-bold text-teal-900">
                    {preset.gstPercent}% GST
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                    {preset.typicalUnitWeightGrams} g
                  </span>
                  <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 sm:inline">
                    {formatINR(preset.suggestedSellingPricePaise)}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* Popular quick pills */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-semibold text-slate-600">
          Popular:
        </span>
        {featuredPresets.map((preset) => {
          const isSelected = selectedId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePick(preset)}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                isSelected
                  ? "border-teal-700 bg-teal-700 text-white"
                  : "border-slate-300 bg-white text-slate-800 hover:border-teal-600 hover:bg-teal-50"
              }`}
            >
              <span>{preset.name.split(" (")[0]}</span>
              <span className="opacity-75">{preset.gstPercent}%</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
