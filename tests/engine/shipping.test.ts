import { describe, expect, it } from "vitest";
import {
  computeChargeableWeight,
  findPolyBagPuffWarning,
  findShippingSlabWarning,
  lookupShippingFee,
} from "@/engine/shipping";
import type { ShippingTable } from "@/engine/types";

const zonedTable: ShippingTable = {
  volumetricDivisor: 5000,
  mode: "zoned",
  slabs: [
    { upToGrams: 500, ratesPaise: { local: 3500, regional: 4500, national: 6500 } },
    { upToGrams: 1000, ratesPaise: { local: 5000, regional: 6200, national: 8800 } },
    {
      upToGrams: null,
      additionalStepGrams: 500,
      ratesPaise: { local: 1500, regional: 2000, national: 2800 },
    },
  ],
};

const flatTable: ShippingTable = {
  volumetricDivisor: 5000,
  mode: "flat_national",
  slabs: [
    { upToGrams: 500, ratesPaise: { flat: 6000 } },
    { upToGrams: 1000, ratesPaise: { flat: 8500 } },
  ],
};

describe("shipping.ts", () => {
  it("uses actual weight when actual > volumetric", () => {
    const weight = computeChargeableWeight(400, 20, 15, 5, 5000);
    expect(weight).toEqual({
      actualWeightGrams: 400,
      volumetricWeightGrams: 300,
      chargeableWeightGrams: 400,
      isVolumetric: false,
    });
  });

  it("uses volumetric weight when L*B*H/5000 beats actual weight", () => {
    // 30 * 25 * 10 = 7500 -> 1500 g volumetric vs 400 g actual
    const weight = computeChargeableWeight(400, 30, 25, 10, 5000);
    expect(weight).toEqual({
      actualWeightGrams: 400,
      volumetricWeightGrams: 1500,
      chargeableWeightGrams: 1500,
      isVolumetric: true,
    });
  });

  it("looks up zoned slabs including overflow incremental steps", () => {
    expect(lookupShippingFee(400, zonedTable, "local").feePaise).toBe(3500);
    expect(lookupShippingFee(400, zonedTable, "national").feePaise).toBe(6500);
    expect(lookupShippingFee(850, zonedTable, "regional").feePaise).toBe(6200);
    // 1400g -> 1000g base (8800) + 1 step of 500g (2800) = 11600
    expect(lookupShippingFee(1400, zonedTable, "national").feePaise).toBe(11600);
  });

  it("looks up flat_national shipping regardless of selected zone", () => {
    expect(lookupShippingFee(450, flatTable, "local").feePaise).toBe(6000);
    expect(lookupShippingFee(450, flatTable, "national").feePaise).toBe(6000);
    expect(lookupShippingFee(700, flatTable, "regional").feePaise).toBe(8500);
  });

  it("warns when chargeable weight is within 100g above a cheaper slab", () => {
    const warn = findShippingSlabWarning(540, zonedTable, "national", 100);
    expect(warn).toEqual({
      gramsToCut: 40,
      savingsPaise: 2300,
      targetSlabGrams: 500,
    });

    expect(findShippingSlabWarning(650, zonedTable, "national", 100)).toBeNull();
  });

  it("returns null fee when slab rate is null", () => {
    const unknownTable: ShippingTable = {
      volumetricDivisor: 5000,
      mode: "flat_national",
      slabs: [{ upToGrams: 500, ratesPaise: { flat: null } }],
    };
    expect(lookupShippingFee(400, unknownTable, "national").feePaise).toBeNull();
  });

  it("flags 430–500g poly-bag puff danger zone when next slab costs more", () => {
    const puff = findPolyBagPuffWarning(460, zonedTable, "national");
    expect(puff).toEqual({
      currentGrams: 460,
      ceilingGrams: 500,
      extraSlabCostPaise: 2300,
    });

    expect(findPolyBagPuffWarning(350, zonedTable, "national")).toBeNull();
    expect(findPolyBagPuffWarning(520, zonedTable, "national")).toBeNull();
  });
});
