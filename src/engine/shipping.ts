import type {
  ChargeableWeightResult,
  ShippingSlab,
  ShippingTable,
  ShippingZone,
} from "./types";

export interface ShippingLookupResult {
  feePaise: number | null;
  slabMaxGrams: number | null;
  placeholder: boolean;
}

export interface ShippingSlabWarningInfo {
  gramsToCut: number;
  savingsPaise: number;
  targetSlabGrams: number;
}

/**
 * Computes chargeable weight in grams = max(actualWeightGrams, volumetricWeightGrams),
 * where volumetricWeight (kg) = (L * B * H) / divisor, i.e. in grams = ceil((L * B * H * 1000) / divisor).
 */
export function computeChargeableWeight(
  actualWeightGrams: number,
  lengthCm: number,
  breadthCm: number,
  heightCm: number,
  volumetricDivisor: number
): ChargeableWeightResult {
  const safeActual = Math.max(0, Math.round(actualWeightGrams));
  const safeDivisor = volumetricDivisor > 0 ? volumetricDivisor : 5000;
  const safeL = Math.max(0, lengthCm);
  const safeB = Math.max(0, breadthCm);
  const safeH = Math.max(0, heightCm);

  const volumetricWeightGrams =
    safeL > 0 && safeB > 0 && safeH > 0
      ? Math.ceil((safeL * safeB * safeH * 1000) / safeDivisor)
      : 0;

  const chargeableWeightGrams = Math.max(safeActual, volumetricWeightGrams);

  return {
    actualWeightGrams: safeActual,
    volumetricWeightGrams,
    chargeableWeightGrams,
    isVolumetric: volumetricWeightGrams > safeActual,
  };
}

function getSlabRatePaise(
  slab: ShippingSlab,
  mode: ShippingTable["mode"],
  zone: ShippingZone
): number | null {
  if (mode === "flat_national") {
    return slab.ratesPaise.flat ?? slab.ratesPaise.national ?? null;
  }
  const zonedRate = slab.ratesPaise[zone];
  if (zonedRate !== undefined) {
    return zonedRate;
  }
  return slab.ratesPaise.flat ?? null;
}

/**
 * Looks up shipping cost in paise for chargeableWeightGrams across finite slabs
 * and optional open-ended incremental slabs (upToGrams === null).
 */
export function lookupShippingFee(
  chargeableWeightGrams: number,
  shippingTable: ShippingTable | undefined,
  zone: ShippingZone
): ShippingLookupResult {
  if (!shippingTable || shippingTable.slabs.length === 0) {
    return { feePaise: null, slabMaxGrams: null, placeholder: false };
  }

  const weight = Math.max(1, Math.round(chargeableWeightGrams));
  const finiteSlabs = shippingTable.slabs
    .filter((s): s is ShippingSlab & { upToGrams: number } => s.upToGrams !== null)
    .sort((a, b) => a.upToGrams - b.upToGrams);

  for (const slab of finiteSlabs) {
    if (weight <= slab.upToGrams) {
      return {
        feePaise: getSlabRatePaise(slab, shippingTable.mode, zone),
        slabMaxGrams: slab.upToGrams,
        placeholder: Boolean(slab.placeholder),
      };
    }
  }

  const overflowSlab = shippingTable.slabs.find((s) => s.upToGrams === null);
  if (!overflowSlab) {
    const lastFinite = finiteSlabs[finiteSlabs.length - 1];
    if (!lastFinite) {
      return { feePaise: null, slabMaxGrams: null, placeholder: false };
    }
    return {
      feePaise: getSlabRatePaise(lastFinite, shippingTable.mode, zone),
      slabMaxGrams: lastFinite.upToGrams,
      placeholder: Boolean(lastFinite.placeholder),
    };
  }

  const stepRate = getSlabRatePaise(overflowSlab, shippingTable.mode, zone);
  if (stepRate === null) {
    return {
      feePaise: null,
      slabMaxGrams: null,
      placeholder: Boolean(overflowSlab.placeholder),
    };
  }

  const highestFinite = finiteSlabs[finiteSlabs.length - 1];
  const baseWeight = highestFinite ? highestFinite.upToGrams : 0;
  const baseFee = highestFinite
    ? getSlabRatePaise(highestFinite, shippingTable.mode, zone)
    : 0;

  if (baseFee === null) {
    return {
      feePaise: null,
      slabMaxGrams: null,
      placeholder: Boolean(highestFinite?.placeholder || overflowSlab.placeholder),
    };
  }

  const stepGrams =
    overflowSlab.additionalStepGrams && overflowSlab.additionalStepGrams > 0
      ? overflowSlab.additionalStepGrams
      : 500;
  const extraGrams = Math.max(0, weight - baseWeight);
  const extraSteps = Math.ceil(extraGrams / stepGrams);
  const currentSlabCeiling = baseWeight + extraSteps * stepGrams;

  return {
    feePaise: baseFee + extraSteps * stepRate,
    slabMaxGrams: currentSlabCeiling,
    placeholder: Boolean(highestFinite?.placeholder || overflowSlab.placeholder),
  };
}

/**
 * Checks whether the product's chargeable weight is within `maxNearGrams` (default 100g)
 * above a cheaper shipping slab boundary.
 */
export function findShippingSlabWarning(
  chargeableWeightGrams: number,
  shippingTable: ShippingTable | undefined,
  zone: ShippingZone,
  maxNearGrams = 100
): ShippingSlabWarningInfo | null {
  if (!shippingTable || chargeableWeightGrams <= 0) {
    return null;
  }

  const current = lookupShippingFee(chargeableWeightGrams, shippingTable, zone);
  if (current.feePaise === null) {
    return null;
  }

  const finiteBoundaries = shippingTable.slabs
    .filter((s): s is ShippingSlab & { upToGrams: number } => s.upToGrams !== null)
    .map((s) => s.upToGrams)
    .sort((a, b) => a - b);

  // Also include step boundaries above the highest finite slab if applicable
  const overflowSlab = shippingTable.slabs.find((s) => s.upToGrams === null);
  const candidateBoundaries = [...finiteBoundaries];
  if (overflowSlab && finiteBoundaries.length > 0) {
    const highest = finiteBoundaries[finiteBoundaries.length - 1];
    const step =
      overflowSlab.additionalStepGrams && overflowSlab.additionalStepGrams > 0
        ? overflowSlab.additionalStepGrams
        : 500;
    if (chargeableWeightGrams > highest) {
      const stepsAbove = Math.floor((chargeableWeightGrams - highest - 1) / step);
      const prevStepBoundary = highest + stepsAbove * step;
      if (prevStepBoundary > highest) {
        candidateBoundaries.push(prevStepBoundary);
      }
    }
  }

  // Find the closest boundary just below chargeableWeightGrams
  const belowBoundaries = candidateBoundaries
    .filter((b) => chargeableWeightGrams > b && chargeableWeightGrams - b <= maxNearGrams)
    .sort((a, b) => b - a);

  for (const targetSlabGrams of belowBoundaries) {
    const lowerLookup = lookupShippingFee(targetSlabGrams, shippingTable, zone);
    if (
      lowerLookup.feePaise !== null &&
      lowerLookup.feePaise < current.feePaise
    ) {
      return {
        gramsToCut: chargeableWeightGrams - targetSlabGrams,
        savingsPaise: current.feePaise - lowerLookup.feePaise,
        targetSlabGrams,
      };
    }
  }

  return null;
}

export interface PolyBagPuffWarningInfo {
  currentGrams: number;
  ceilingGrams: number;
  extraSlabCostPaise: number;
}

/**
 * Warns when chargeable weight sits in the 430–500g danger zone where a puffed
 * or loosely taped poly bag can get scanner-billed at the next (1 kg) shipping slab.
 */
export function findPolyBagPuffWarning(
  chargeableWeightGrams: number,
  shippingTable: ShippingTable | undefined,
  zone: ShippingZone
): PolyBagPuffWarningInfo | null {
  if (
    !shippingTable ||
    chargeableWeightGrams < 430 ||
    chargeableWeightGrams > 500
  ) {
    return null;
  }

  const current = lookupShippingFee(chargeableWeightGrams, shippingTable, zone);
  const nextSlab = lookupShippingFee(501, shippingTable, zone);

  if (
    current.feePaise === null ||
    nextSlab.feePaise === null ||
    nextSlab.feePaise <= current.feePaise
  ) {
    return null;
  }

  return {
    currentGrams: chargeableWeightGrams,
    ceilingGrams: 500,
    extraSlabCostPaise: nextSlab.feePaise - current.feePaise,
  };
}
