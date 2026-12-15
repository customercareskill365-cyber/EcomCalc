# Rate Card Update Guide (`docs/RATE_CARD_GUIDE.md`)

All marketplace fees live in dated JSON files under `src/data/rates/`. Never edit calculation formulas in `src/engine/` to change fees, and **never overwrite an old rate-card file** — always add a new dated file so you preserve fee history.

---

## 1. Where Rate Cards Live

```text
src/data/rates/
├─ amazon/2026-09-07.json
├─ flipkart/2026-08-23.json
└─ meesho/2026-11-12.json
```

When a platform announces a fee change (for example Amazon on `2027-03-15`), create a new file:
`src/data/rates/amazon/2027-03-15.json`.

---

## 2. Units Used in Every JSON File

To avoid floating-point rounding bugs, all amounts use **integers**:

- **Money (`Paise`):** multiply rupees by `100`.
  - `₹65` → `6500`
  - `₹1,000` → `100000`
  - `₹0` → `0`
- **Percentages (`Bps` / Basis Points):** multiply `%` by `100`.
  - `0%` → `0`
  - `12.5%` → `1250`
  - `18%` → `1800`
  - `100%` (e.g. 100% of forward shipping) → `10000`
- **Unknown values:** set the field to `null`. The app will automatically show **`"not set — enter your own fee"`** in the UI so sellers never mistake a guess for a real rate.

---

## 3. Step-by-Step: Replacing Placeholder Rates with Verified Seller Account Rates

1. **Log in to a real seller account** on Amazon.in Seller Central, Flipkart Seller Hub, and Meesho Supplier Panel (one person enters, a second person cross-checks).
2. **Copy the latest JSON file** for that platform to a new file named `<YYYY-MM-DD>.json` matching the fee effective date.
3. **Update the header metadata:**
   - `"effectiveFrom": "YYYY-MM-DD"`
   - `"lastVerified": "YYYY-MM-DD"` (updates `"Rates last checked: <date>"` on every screen)
   - `"sourceUrls": [ ... ]` (official fee schedule link or dashboard reference)
   - Set `"placeholder": false` at the top level **and** remove or set `"placeholder": false` on every fee band once you replace the placeholder numbers. When no active fee has `"placeholder": true`, the yellow `"Placeholder rates — not real"` banner disappears automatically.
4. **Update each fee section:**
   - `commissionByCategory`: sorted price bands per category (`maxPricePaise` upper limit incl. GST, or `null` for "above all lower bands"). Example for `"0% below ₹1,000"`:
     ```json
     [
       { "maxPricePaise": 100000, "rateBps": 0, "placeholder": false },
       { "maxPricePaise": null, "rateBps": 1500, "placeholder": false }
     ]
     ```
   - `closingFeesByFulfilment`: flat `feePaise` per price band for each fulfilment option (`easy_ship`, `self_ship`, `fba` on Amazon; `standard`, `smart` on Flipkart; `standard` on Meesho).
   - `collectionFees`: separate `prepaid` and `cod` arrays supporting percentage (`rateBps`), fixed rupee (`fixedPaise`), or both.
   - `shippingByFulfilment`: weight slabs (`upToGrams`) with `"mode": "zoned"` (`local`, `regional`, `national`) or `"mode": "flat_national"` (`flat`), plus an open-ended overflow slab (`"upToGrams": null, "additionalStepGrams": 1000`).
   - `returnsAndRtoByFulfilment`:
     - `rto`: `chargeForwardShipping` (`true`/`false`), plus either `returnShippingFlatPaise` or `returnShippingPercentOfForwardBps` (set to `null` if unknown).
     - `customerReturn`: `flatReverseShippingPaise` or `reverseShippingPercentOfForwardBps`.
   - `penalties`: `lateDispatchPaise`, `sellerCancellationBps`, and `wrongWeightDisputeNote`.
5. **Point `src/lib/rateCards.ts` to the new file:**
   Update the JSON import at the top of `src/lib/rateCards.ts`, for example:
   ```ts
   import amazonRateCardJson from "@/data/rates/amazon/2027-03-15.json";
   ```
6. **Verify before deploying:**
   Run the unit tests and static build:
   ```bash
   npm test
   npx tsc --noEmit
   npm run build
   ```
7. **Record the check in `docs/SOURCES.md`** with the check date and who reviewed it.
