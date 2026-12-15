# Data Sources & Verification Log (`docs/SOURCES.md`)

> Last updated: **15 Dec 2026**
>
> **Important:** All three marketplace rate cards in `src/data/rates/` currently contain **placeholder fee structures** (`"placeholder": true`) and `null` for unconfirmed fees. Replace them with verified numbers checked inside real seller accounts before launching publicly.

---

## 1. Platform Rate Cards (`src/data/rates/`)

| Platform | File | Effective Date | Last Checked | Status | Primary / Reference Links |
|---|---|---|---|---|---|
| Amazon.in | `src/data/rates/amazon/2026-09-07.json` | `2026-09-07` | `2026-12-15` | **Partial (`0% <= ₹1,000` verified; closing/shipping placeholders)** | [Official Amazon Fee Schedule](https://sell.amazon.in/fees-and-pricing/fee-schedule), [Mar 2026 Zero Referral Release](https://press.aboutamazon.com/in/2026/3/amazon-announces-zero-referral-fees-on-over-12-5-crore-products-sellers-to-save-up-to-70-in-fees), [About Amazon Shipping Cut](https://www.aboutamazon.in/news/small-business/amazon-highest-ever-selling-fees-cut), [Blooprint 2026 Timeline](https://blooprint.in/blog/amazon-fee-changes-2026-india/) |
| Flipkart | `src/data/rates/flipkart/2026-08-23.json` | `2026-08-23` | `2026-12-15` | **Partial (`0% <= ₹1,000` & `0%` Fashion verified; fixed/collection/shipping placeholders)** | [Flipkart Fees & Commission](https://seller.flipkart.com/fees-and-commission), [Flipkart Seller API Docs](https://seller.flipkart.com/api-docs/FMSAPI.html), [SWCybernetics 2026 Guide](https://swcybernetics.in/knowledge-base/flipkart-commission-rates-seller-fees-2026), [Blooprint Guide](https://blooprint.in/blog/flipkart-seller-fees-explained/), [YourStory Aug 2026 Restructuring](https://yourstory.com/2026/08/amazon-flipkart-restructure-seller-fees-penalties-ahead-of-festival-season) |
| Meesho | `src/data/rates/meesho/2026-11-12.json` | `2026-11-12` | `2026-12-15` | **Partial (`0%` commission, `₹0` collection, `₹0` RTO return leg verified; shipping/reverse-shipping placeholders)** | [Meesho Official Pricing](https://supplier.meesho.com/pricing), [Meesho Official Shipping & Returns](https://supplier.meesho.com/shipping), [SWCybernetics Meesho 2026](https://swcybernetics.in/guides/meesho-fee-structure-2026), [ComplyLocal Meesho Charges](https://complylocal.com/blog/meesho-seller-charges/), [EcomVanshika 0% Commission](https://www.ecomvanshika.com/blog/meesho-seller-fees-explained) |

---

## 2. Tax & Regulatory Rules (`src/data/tax.json`)

- **Effective Date:** `2025-09-22` (GST 2.0 apparel/footwear rationalization), **Last Checked:** `2026-12-15`
- **GST TCS (Sec. 52 CGST): 0.5%** on net taxable value (since 10 Jul 2024) — [Taxmann TCS Guide](https://www.taxmann.com/post/blog/what-is-tcs-tax-collected-at-source-under-gst/)
- **Income-Tax TDS (Sec. 194-O): 0.1%** on gross sale (5% without PAN/Aadhaar, since 1 Oct 2024) — [Income Tax Dept Sec. 194-O](https://incometaxindia.gov.in/w/section-194-o-6)
- **Apparel / Footwear ₹2,500 GST Threshold:** 5% up to ₹2,500, 18% above ₹2,500 (since 22 Sep 2025) — [PIB GST 2.0 Notification](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/sep/doc202595629301.pdf), [TaxGuru Textile GST Analysis](https://taxguru.in/goods-and-service-tax/impact-rate-rationalization-gst-2-0-regime-textile-sector.html)
- **Intra-State GST Enrolment Number (Notification 34/2023-CT):** [TheMunim E-Commerce GST Guide](https://themunim.com/blog/ecommerce-gst-registration/)

---

## 3. Category Benchmarks (`src/data/categories.json`)

- **Last Checked:** `2026-12-15`
- **RTO & COD Category Ranges:**
  - [ClickPost India E-Commerce RTO Statistics 2026](https://www.clickpost.ai/blog/ecommerce-rto-statistics-india)
  - [Base RTO Rate by Product Category in India](https://base.com/en-IN/blog/rto-rate-by-product-category-india/)
  - [Base COD Return Rates 2026 Report](https://base.com/en-IN/blog/cod-return-rates-by-product-category-in-india-2026-report/)
  - [Lokally India E-Commerce RTO Statistics 2025](https://getlokally.com/blog/india-ecommerce-rto-statistics-2025)

---

## 4. Festival & Sale Calendar (`src/data/calendar.json`)

- **Last Checked:** `2026-12-15`
- **Big Billion Days 2026 (~8–9 Oct):** [Digit](https://www.digit.in/news/general/flipkart-big-billion-days-2026-date-offers-and-more-details.html)
- **Great Indian Festival 2026 (~8–9 Oct):** [FoneArena](https://www.fonearena.com/blog/492788/amazon-great-indian-festival-2026-date.html/amp)
