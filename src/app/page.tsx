"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AnimeMascotCoach } from "@/components/AnimeMascotCoach";
import { CalculatorForm } from "@/components/CalculatorForm";
import { ComboAndStressBar } from "@/components/ComboAndStressBar";
import { FeeOverrideModal } from "@/components/FeeOverrideModal";
import { PlaceholderBanner } from "@/components/PlaceholderBanner";
import { PlatformCards } from "@/components/PlatformCards";
import { TargetPriceSolver } from "@/components/TargetPriceSolver";
import { TaxDisclaimerFooter } from "@/components/TaxDisclaimerFooter";
import { WarningsBanner } from "@/components/WarningsBanner";
import { WaterfallChart as WaterfallChartSection } from "@/components/WaterfallChart";
import { computeProductScore } from "@/engine/productScore";
import { calculateAllPlatforms } from "@/engine/profit";
import { findShippingSlabWarning } from "@/engine/shipping";
import type {
  CalculatorInput,
  FragilityLevel,
  PackSimulationItem,
  PlatformFeeOverrides,
  PlatformId,
} from "@/engine/types";
import {
  createDefaultDraftState,
  type DraftCalculatorState,
} from "@/lib/defaults";
import { RATE_CARDS, TAX_CONFIG, getCategoryById } from "@/lib/rateCards";
import {
  loadActiveDraft,
  saveActiveDraft,
  saveProductToDevice,
} from "@/lib/storage";

export default function CalculatorPage() {
  const [draft, setDraft] = useState<DraftCalculatorState>(() =>
    createDefaultDraftState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [overridePlatform, setOverridePlatform] = useState<PlatformId | null>(
    null
  );
  const [justSaved, setJustSaved] = useState(false);
  const [stressTestActive, setStressTestActive] = useState(false);
  const [activePackBackup, setActivePackBackup] =
    useState<CalculatorInput | null>(null);

  useEffect(() => {
    let active = true;
    loadActiveDraft().then((loaded) => {
      if (active) {
        setDraft(loaded);
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveActiveDraft(draft);
  }, [draft, hydrated]);

  const categoryMeta = useMemo(
    () => getCategoryById(draft.input.categoryId),
    [draft.input.categoryId]
  );

  const evaluatedInput = useMemo<CalculatorInput>(() => {
    if (!stressTestActive) return draft.input;
    return {
      ...draft.input,
      rtoBps: Math.min(10000, draft.input.rtoBps + 1000),
      customerReturnBps: Math.min(10000, draft.input.customerReturnBps + 300),
    };
  }, [draft.input, stressTestActive]);

  const summary = useMemo(
    () =>
      calculateAllPlatforms(
        evaluatedInput,
        RATE_CARDS,
        TAX_CONFIG,
        draft.overridesByPlatform,
        categoryMeta
      ),
    [evaluatedInput, draft.overridesByPlatform, categoryMeta]
  );

  const bestPlatformId: PlatformId = summary.bestPlatform ?? "meesho";
  const bestResult = summary.results[bestPlatformId];

  const bestScoreResult = useMemo(() => {
    const card = RATE_CARDS[bestPlatformId];
    const table = card.shippingByFulfilment[bestResult.fulfilmentId];
    const slabWarn = findShippingSlabWarning(
      bestResult.chargeableWeight.chargeableWeightGrams,
      table,
      evaluatedInput.shippingZone,
      100
    );
    return computeProductScore({
      categoryMeta,
      platform: bestPlatformId,
      sellingPriceInclGstPaise: evaluatedInput.sellingPriceInclGstPaise,
      chargeableWeight: bestResult.chargeableWeight,
      shippingSlabWarning: slabWarn,
      profitMarginBps: bestResult.profitMarginBps,
      fragility: draft.fragility,
      competitionRating: draft.competitionRating,
      demandRating: draft.demandRating,
      expectedRtoBpsOverride: evaluatedInput.rtoBps,
      codShareBpsOverride: evaluatedInput.codShareBps,
    });
  }, [
    bestPlatformId,
    bestResult,
    categoryMeta,
    evaluatedInput,
    draft.fragility,
    draft.competitionRating,
    draft.demandRating,
  ]);

  const combinedWarnings = useMemo(() => {
    return [
      ...summary.results.amazon.warnings,
      ...summary.results.flipkart.warnings,
      ...summary.results.meesho.warnings,
    ];
  }, [summary]);

  const handleInputChange = (nextInput: CalculatorInput) => {
    setActivePackBackup(null);
    setDraft((prev) => ({
      ...prev,
      input: nextInput,
    }));
  };

  const handleFragilityChange = (fragility: FragilityLevel) => {
    setDraft((prev) => ({
      ...prev,
      fragility,
    }));
  };

  const handleApplyComboPack = (item: PackSimulationItem) => {
    setActivePackBackup((prev) => prev ?? draft.input);
    setDraft((prev) => ({
      ...prev,
      input: item.inputUsed,
    }));
  };

  const handleRestoreSinglePack = () => {
    if (!activePackBackup) return;
    setDraft((prev) => ({
      ...prev,
      input: activePackBackup,
    }));
    setActivePackBackup(null);
  };

  const handleSaveOverride = (
    platform: PlatformId,
    next: PlatformFeeOverrides
  ) => {
    setDraft((prev) => ({
      ...prev,
      overridesByPlatform: {
        ...prev.overridesByPlatform,
        [platform]: next,
      },
    }));
  };

  const handleSaveProduct = async () => {
    const cleanName = draft.productName.trim() || "Untitled Product";
    const id = `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
    await saveProductToDevice({
      id,
      name: cleanName,
      savedAtIso: new Date().toISOString().slice(0, 10),
      input: draft.input,
      overridesByPlatform: draft.overridesByPlatform,
    });
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2500);
  };

  // Lazy-load WaterfallChart on client seamlessly, already client-guarded inside component
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Take-Home Profit Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare real profit per order on Amazon.in, Flipkart, and Meesho
            after GST, fees, shipping, RTO, and returns.
          </p>
        </div>

        <Link
          href="/score/"
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 self-start rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-900 hover:bg-teal-100"
        >
          <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
          Check Product Risk Score
        </Link>
      </div>

      <PlaceholderBanner visible={summary.anyPlaceholderInUse} />

      <CalculatorForm
        productName={draft.productName}
        onProductNameChange={(name) =>
          setDraft((prev) => ({ ...prev, productName: name }))
        }
        input={draft.input}
        onInputChange={handleInputChange}
        onFragilityChange={handleFragilityChange}
        onSaveProduct={handleSaveProduct}
        justSaved={justSaved}
      />

      <AnimeMascotCoach
        bestResult={bestResult}
        warnings={combinedWarnings}
        rank={bestScoreResult.rank}
        stressTestActive={stressTestActive}
      />

      <WarningsBanner warnings={combinedWarnings} />

      <ComboAndStressBar
        baseInput={draft.input}
        overridesByPlatform={draft.overridesByPlatform}
        categoryMeta={categoryMeta}
        stressTestActive={stressTestActive}
        onToggleStressTest={setStressTestActive}
        activePackBackup={activePackBackup}
        onApplyComboPack={handleApplyComboPack}
        onRestoreSinglePack={handleRestoreSinglePack}
      />

      <PlatformCards
        results={summary.results}
        bestPlatform={summary.bestPlatform}
        overridesByPlatform={draft.overridesByPlatform}
        onOpenOverride={(platform) => setOverridePlatform(platform)}
      />

      <WaterfallChartSection
        results={summary.results}
        bestPlatform={summary.bestPlatform}
      />

      <TargetPriceSolver
        baseInput={evaluatedInput}
        overridesByPlatform={draft.overridesByPlatform}
        categoryMeta={categoryMeta}
        onApplySellingPrice={(pricePaise, gstPercent) =>
          setDraft((prev) => ({
            ...prev,
            input: {
              ...prev.input,
              sellingPriceInclGstPaise: pricePaise,
              productGstPercent: gstPercent,
            },
          }))
        }
      />

      <TaxDisclaimerFooter />

      {overridePlatform && (
        <FeeOverrideModal
          platform={overridePlatform}
          rateCard={RATE_CARDS[overridePlatform]}
          currentOverrides={draft.overridesByPlatform[overridePlatform] ?? {}}
          onSave={handleSaveOverride}
          onClose={() => setOverridePlatform(null)}
        />
      )}
    </div>
  );
}
