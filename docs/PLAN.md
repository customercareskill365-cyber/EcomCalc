# Plan: Profit + Product-Risk App for New Indian Sellers (Amazon · Flipkart · Meesho)

> Status: **PLAN ONLY**, not built. Research done 15 Dec 2026. App name not decided yet.
> Every number below that comes from the internet is marked with its source. Where sources disagree, this plan says so. Nothing here is "real data" unless a source is linked.

---

## 0. The short version

1. **Build the profit calculator first.** It is the feature people will use every day, it can be very accurate, and it needs no scraping. Nobody else is doing a clean 3-platform side-by-side with GST input credit, TCS/TDS and RTO cost built in.
2. **The "product score" can be honest but not magic.** There is **no public data source** that gives RTO % or COD % for a specific product. The app can use *category-level* benchmarks (from logistics companies' reports) + simple rules (fragile? heavy? size-based?) + the seller's own numbers. Label it as an **estimate**, always.
3. **Fees change often** (Amazon changed fees in Mar 2026 and again Sep 2026; Flipkart revised in Nov 2025 and Aug 2026). So fees must live in a **separate, dated "rate card" file** that you update by hand (or with a small admin page), not inside the app's code.
4. **No scraping of Amazon/Flipkart/Meesho.** It breaks their terms and breaks often. Use official seller APIs only later, only with the seller's own login, only for their own data.
5. **Start as a free, offline-friendly PWA, in US English only.** All three platforms (Amazon, Flipkart, Meesho) must be equally accurate from day one. Money-making is parked: first a one-month test, then decide.

---

## 1. Who it is for

- First-time sellers in India, often doing this full-time (~12 hours/day), selling low-price items (₹150–₹1,500) mostly on Meesho and Flipkart, some on Amazon.
- On a phone most of the time → **mobile-first PWA**, works on slow internet, installable from the browser, no Play Store needed.
- Their biggest pain: they *think* they made ₹150 on an order, but after commission, shipping, GST on fees, RTO and returns, they made ₹20 — or lost money.

---

## 2. Feature 1 — Take-home profit calculator (the core)

### 2.1 Inputs (simple mode)
| Input | Example | Notes |
|---|---|---|
| Selling price (incl. GST) | ₹499 | What the buyer pays |
| Product GST rate | 5% | Dropdown: 0 / 5 / 18 / 40 (see GST 2.0 below) |
| Buying cost | ₹200 | Ask "with GST bill or without?" (decides input tax credit) |
| Packaging | ₹20 | Box, poly bag, tape, label |
| Weight + size (L×B×H) | 400 g, 20×15×5 cm | Needed for shipping slab (volumetric weight = L×B×H/5000) |
| Category | Kurti | Picks commission % and default RTO estimate |
| Seller state + "ship within state only?" | Assam | Decides IGST vs CGST/SGST, and GST registration rules |
| GST registered? | Yes/No | Changes whether input credit can be claimed |

**Advanced mode** adds: expected RTO %, customer-return %, COD share, ad spend per order, FBA/Easy Ship/self-ship choice, discount/coupon, and "damaged in return" %.

### 2.2 What gets subtracted (per platform)

| Deduction | Amazon.in | Flipkart | Meesho |
|---|---|---|---|
| Commission / referral fee | **0% under ₹1,000** in most categories since 16 Mar 2026; category % above that ([Amazon press](https://press.aboutamazon.com/in/2026/3/amazon-announces-zero-referral-fees-on-over-12-5-crore-products-sellers-to-save-up-to-70-in-fees), [About Amazon](https://www.aboutamazon.in/news/small-business/amazon-seller-fee-reduction-zero-referral-march-2026)) | Category % (third-party tables show ~2–25%); several sites report 0% under ₹1,000 — **not confirmed from Flipkart directly** ([swcybernetics](https://swcybernetics.in/knowledge-base/flipkart-commission-rates-seller-fees-2026), [blooprint](https://blooprint.in/blog/flipkart-seller-fees-explained/)) | **0% commission** ([ecomvanshika](https://www.ecomvanshika.com/blog/meesho-seller-fees-explained), [complylocal](https://complylocal.com/blog/meesho-seller-charges/)) |
| Closing / fixed fee | Yes, by price band and channel; +₹1 (≤₹500) / +₹3 (>₹500) from 7 Sep 2026 per secondary sources ([blooprint timeline](https://blooprint.in/blog/amazon-fee-changes-2026-india/), [zoutons](https://zoutons.com/news/amazon-seller-closing-fee-shipping-2026)) | Yes, by price slab (sources quote ₹5–₹60, they disagree) | No |
| Collection / payment fee | None separately (per secondary sources) | Sources disagree: ~1.8–2.5%, some say COD only | No |
| Shipping / weight handling | Easy Ship national from ₹65 (was ₹77) ([About Amazon](https://www.aboutamazon.in/news/small-business/amazon-highest-ever-selling-fees-cut)); regional ~₹39 per a secondary reading ([zoutons](https://zoutons.com/news/amazon-weight-handling-fee-2026)) | Weight + zone (local/zonal/national) | Weight + zone; sources quote ₹27–₹90 forward |
| GST on all fees | 18% | 18% | 18% on shipping |
| Customer return (reverse) shipping | Yes | Yes | Yes (~₹150+ for ≤500 g per one source — verify) |
| RTO (undelivered) cost | Forward shipping lost + possibly return leg | Same | **Sources conflict**: some say free, some say ₹75–₹140 or ~half forward rate ([swcybernetics](https://swcybernetics.in/guides/meesho-fee-structure-2026), [digitalwithankur](https://digitalwithankur.com/meesho-seller-fees/)) |
| GST TCS (Sec. 52 CGST) | **0.5%** of net taxable value (since 10 Jul 2024) | 0.5% | 0.5% |
| Income-tax TDS (194-O) | **0.1%** (since 1 Oct 2024); 5% if no PAN/Aadhaar ([Income Tax Dept](https://incometaxindia.gov.in/w/section-194-o-6), [taxaj](https://www.taxaj.com/learn/tds-on-ecommerce-payments-194o/)) | 0.1% | 0.1% |
| Penalties | Late dispatch, cancellation | Flat penalties since 23 Aug 2026 per secondary source ([YourStory](https://yourstory.com/2026/08/amazon-flipkart-restructure-seller-fees-penalties-ahead-of-festival-season)) | Some, verify |

**Important honesty points the app must show:**
- **TCS and TDS are not lost money.** They are *advance tax* you can claim back (TCS in your GST return, TDS in your income-tax return). The app shows two numbers: **"Cash in bank"** (after TCS/TDS) and **"Real profit"** (TCS/TDS added back as recoverable).
- **GST on fees is recoverable only if you are GST-registered** and file returns. For an unregistered/enrolment-number seller, the 18% on fees is a real cost.
- **The GST you collect from the buyer is not yours.** ₹499 at 5% GST → ₹475.24 is your sale, ₹23.76 goes to the government (minus input credit on purchase + fees).

### 2.3 Worked example (to show the logic — fee numbers are placeholders, not current rates)
Selling price ₹499 · GST 5% · buy ₹200 (with 5% GST bill) · packaging ₹20 · 400 g · Meesho-style 0% commission · forward shipping ₹60 + 18% GST · RTO 20% · returns 5%.

| Line | ₹ |
|---|---|
| Sale value excl. GST (499 ÷ 1.05) | 475.24 |
| − Output GST payable (net of input credit on purchase ₹9.52 and on shipping GST ₹10.80) | −3.44 |
| − Product cost excl. GST | −190.48 |
| − Packaging | −20.00 |
| − Shipping (excl. GST, GST credited above) | −60.00 |
| − Expected RTO/return loss (25% × lost shipping + packaging ≈ ₹80) | −20.00 |
| **Real profit per order shipped** | **≈ ₹181** |
| TCS (0.5%) + TDS (0.1%) held back — recoverable | ≈ ₹2.85 (shown separately) |

The app always shows this as a **waterfall chart** (₹499 → ... → ₹181) so the beginner sees exactly where the money goes.

### 2.4 Extra calculators (cheap to build, very useful)
- **Price for target profit**: "I want ₹100 in hand on Flipkart — what should my price be?" (solves backwards; handles price bands where fees jump).
- **Break-even ROAS / max ad spend per order**: break-even ROAS = selling price ÷ profit before ads. E.g. ₹499 ÷ ₹181 ≈ 2.8 → any ad campaign below ROAS 2.8 loses money.
- **Price-band warnings**: "If you price at ₹1,005 instead of ₹999 on Amazon, you start paying referral fee — you lose ₹X." Same for the **GST ₹2,500 threshold on apparel/footwear** (5% ≤ ₹2,500, 18% above, since 22 Sep 2025 — [PIB](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/sep/doc202595629301.pdf), [TaxGuru](https://taxguru.in/goods-and-service-tax/impact-rate-rationalization-gst-2-0-regime-textile-sector.html)).
- **Monthly P&L**: orders × profit − fixed costs (rent, internet, salary) = can I live on this?
- **Settlement reconciler (Phase 3)**: upload the platform's payment report (CSV/Excel) → app checks if you were charged correctly. Sellers love this; wrong weight charges are common.

### 2.5 Keeping fees updated (the hard part)
- **How often fees change:** Amazon: Aug 2025, Mar 2026, Sep 2026 (3 changes in ~13 months). Flipkart: Nov 2025, Aug 2026. Meesho: changes shipping/return rules a few times a year. → **Expect a change every 3–6 months per platform, more around festive season.**
- **How the app handles it:**
  1. All fees live in a versioned **rate-card JSON** (`rates/amazon/2026-09-07.json`, etc.) with an "effective from" date and a source link.
  2. The app shows **"Rates last checked: 12 Dec 2026"** on every result.
  3. A **monthly check** (you, ~1 hour/month) against official pages: [Amazon fee schedule](https://sell.amazon.in/fees-and-pricing/fee-schedule), Flipkart Seller Hub rate card, Meesho supplier panel. A Claude scheduled task can watch the public pages and alert you if they change — but **a human approves every update**.
  4. **"My actual fee" override**: the seller can type the real fee from their own dashboard. Seller-specific rate cards differ (Flipkart in particular).
  5. Later (Phase 3): for Amazon, the official **SP-API Product Fees API** returns the seller's real fee estimate for their own SKU/ASIN ([docs](https://developer-docs.amazon.com/sp-api/docs/product-fees-api)). Needs the seller to authorise the app. Flipkart's API covers listings/orders/returns, not a fee estimator ([FK API docs](https://seller.flipkart.com/api-docs/FMSAPI.html)). Meesho has no public API (only partner integrations like Unicommerce — [Unicommerce](https://support.unicommerce.com/index.php/knowledge-base/integration-with-meesho/)).

---

## 3. Feature 2 — Product score (RTO first)

### 3.1 What data exists, honestly

| Signal | Is real data available? | Source / method |
|---|---|---|
| **RTO % by category** | **Partly.** Category ranges from logistics companies, not official, and they disagree | [ClickPost](https://www.clickpost.ai/blog/ecommerce-rto-statistics-india): COD RTO ~37.5% vs prepaid ~5.3% (their network); fashion 25–40%, FMCG 8–12%. [Base](https://base.com/en-IN/blog/rto-rate-by-product-category-india/), [Lokally](https://getlokally.com/blog/india-ecommerce-rto-statistics-2025): fashion 25–40%, footwear 20–30%, beauty 18–22%, home 15–20%, electronics 10–15%, books/FMCG 3–6% |
| RTO % for a **specific product** | **No.** Platforms don't publish it | Only the seller's own order reports |
| RTO by **season** | Partly | Unicommerce data via secondary sources: ~39% Nov 2025 vs ~21% Feb 2026 (festive months are worse) |
| **COD share** | Partly | Meesho's IPO prospectus: **~72% of shipped orders COD** ([via ClickPost/Base summaries](https://base.com/en-IN/blog/cod-return-rates-by-product-category-in-india-2026-report/)). No official per-category COD numbers for Amazon/Flipkart |
| Fragility | Rule-based (glass, ceramic, liquid, electronics) — the app's own rules | Fine to do; label as rule |
| Weight/size | Seller enters → exact | Calculated |
| Competition | **No clean source.** Count of search results is visible on the site but scraping it breaks ToS | Seller self-rates (1–5) after a 5-minute manual search, with a checklist |
| Demand | Partly | Google Trends (manual or [Trends API alpha](https://developers.google.com/search/apis/trends), application-only); Amazon Brand Analytics only for brand-registered sellers; festival calendar |

### 3.2 How the score works (simple, transparent)
Score out of 100, **each part shown separately**, never one black-box number:
- **RTO risk (35%)** — category benchmark band → adjusted by price (cheap impulse items and COD-heavy categories score worse), size/fit issues (apparel, footwear), and later the seller's own RTO history.
- **COD dependence (15%)** — category + platform (Meesho = very COD-heavy).
- **Fragility / damage (10%)** — rule list.
- **Weight & size (10%)** — how close to a shipping slab jump; volumetric penalty.
- **Profit margin after expected RTO (20%)** — pulled from the calculator. This is the most "real" part.
- **Competition + demand (10%)** — seller-entered + season.

Each result says: **"Estimate based on category averages from [source]. Your real RTO will show after ~50 orders."** After the seller uploads their own order report, the app replaces the estimate with their actual numbers. That is the honest path to "real data".

### 3.3 Crowd data (later, optional)
With permission, anonymised RTO % per category/pincode-zone from users' uploaded reports → after a few thousand sellers, this becomes **your own unique dataset** nobody else has. Needs a clear privacy policy (DPDP Act 2023).

---

## 4. Feature 3 — Seasonality calendar (India)

Built as a month-by-month calendar + "what to stock 6–8 weeks before" alerts. Dates are fixed each year from public sale announcements; demand direction is general knowledge + Google Trends, labelled as such.

| Month | Big drivers | Products that go up |
|---|---|---|
| Jan | Winter, Makar Sankranti/Pongal/Lohri, Republic Day sales, wedding season | Woollens, thermals, heaters, kites, ethnic wear, gifting |
| Feb | Valentine's, weddings, exam season | Gifts, jewellery, couple items, stationery |
| Mar | Holi, financial year-end, summer starts | Colours/pichkari, white kurtas, coolers start, cotton wear |
| Apr–May | Summer, school holidays, wedding muhurat dates, Akshaya Tritiya | Fans, coolers, sunscreen, cotton clothes, water bottles, gold/artificial jewellery |
| Jun | Monsoon starts, school reopening, Prime Day / summer sales | Raincoats, umbrellas, school bags, stationery |
| Jul–Aug | Monsoon, Raksha Bandhan, Independence Day sales, Teej | Rakhi + gift hampers, rain gear, anti-fungal/home care, tricolour items |
| Sep | Ganesh Chaturthi, Onam, pre-festive stocking, Navratri prep | Puja items, décor, ethnic wear |
| Oct | **Big Billion Days / Great Indian Festival** (both started ~8–9 Oct in 2026 — [digit](https://www.digit.in/news/general/flipkart-big-billion-days-2026-date-offers-and-more-details.html), [fonearena](https://www.fonearena.com/blog/492788/amazon-great-indian-festival-2026-date.html/amp)), Navratri, Durga Puja, Dussehra | Everything; décor, lights, ethnic wear, kitchen, electronics accessories |
| Nov | Diwali (8 Nov 2026), Bhai Dooj, Chhath, wedding season starts | Diyas, lights, sweets boxes, gifting, ethnic + party wear |
| Dec | Weddings, winter, Christmas/New Year, year-end sales | Woollens, party wear, gifts, décor |

App behaviour: "**You sell kurtis. Stock for Navratri by mid-August.**" Also warn: **RTO is highest in festive months** — keep more buffer.

---

## 5. Feature 4 — Listing content advisor

Input: product + category + platform → output: a **shot list** (what photos/videos to make, in what order).

**Platform rules (verify in each seller help centre; figures below are from secondary sources):**
- **Amazon.in:** main image pure white (RGB 255,255,255), product fills ~85% of frame, no text/logo/watermark on main image, ≥1000 px (1600+ px recommended for zoom), up to ~9 images + video for brand-registered sellers ([Amazon India seller blog](https://sell.amazon.in/seller-blog/how-to-do-product-photography-for-amazon), [Photoroom](https://www.photoroom.com/blog/amazon-product-images)).
- **Flipkart:** white background hero, ≥1000×1000 px, 1:1 (3:4 for fashion), blurry/text-on-hero images get suppressed ([getkoro](https://getkoro.app/blog/product-photography-requirements-for-indian-d2c-brands-e-commerce-sellers-2026)).
- **Meesho:** could not confirm official 2026 rules online → app shows "check supplier panel guidelines"; known pattern: clear front image, no watermark, model shots work well for fashion. **Note:** Meesho lower-price buyers decide mostly from the first image.

**Rule engine (examples):**
| Product type | Recommended |
|---|---|
| Apparel / kurti / saree | White main + **model photos** (front, back, side) + close-up of fabric + **size chart infographic** + 10–15 s video of fabric movement |
| Kitchen gadget | White main + **demo video** (biggest RTO-reducer: buyer knows what they get) + "how to use" infographic + lifestyle in a kitchen |
| Jewellery | White main + on-model/ear/neck shot + **size reference** (coin/hand) + macro close-ups |
| Home décor | White main + **lifestyle room shot** + size reference with person/furniture |
| Electronics accessory | White main + compatibility infographic + what's-in-the-box + **unboxing** video |
| Beauty | White main + texture swatch + ingredients infographic + before/after only if allowed |

**Why this matters for RTO:** a lot of RTO/returns are "looked different / wrong size". Size-reference photos and short demo videos directly reduce that. The app should say so.

**AI image help:** suggest tools for background removal + lifestyle scenes (e.g. Canva Magic Studio, Photoroom, Adobe Firefly, Google Gemini image tools). Honest warnings: (1) AI must **not change the product itself** (colour, shape, print) — that causes returns and can break platform rules; (2) the main image should be a real photo of the real product on white; AI only for backgrounds/lifestyle/infographics; (3) model shots for apparel made with AI should be disclosed carefully and checked against platform policy.

---

## 6. Feature 5 — Beginner guidance

- **Day-1 checklist**: PAN, bank account, GST or GST enrolment number, address, which platform first.
- **GST guidance (explain, don't advise):**
  - Selling **across states** through a marketplace → GST registration needed from the first sale.
  - Selling **only within your own state**, turnover under ₹40 lakh (₹20 lakh special states) → since 1 Oct 2023 you can use a **GST enrolment number** instead of registration, if the platform supports it (Notification 34/2023-CT) ([themunim](https://themunim.com/blog/ecommerce-gst-registration/), [taxaj](https://www.taxaj.com/learn/gst-registration-for-ecommerce-sellers-threshold/)). Meesho is the usual home for this.
  - Always end with "talk to a CA" + a link list. The app is not a tax advisor.
- **Which platform first?** Simple decision helper: low price + fashion + small towns → Meesho; branded/quality + higher price → Amazon; electronics/fashion middle → Flipkart. Show profit side-by-side for *their* product.
- **Ads — where and how much** (CPCs from an agency benchmark, not official — [gonukkad](https://www.gonukkad.com/blog/are-marketplace-ads-worth-it-in-india), [upgrowth](https://upgrowth.in/amazon-ads-pricing-india-2026/)):
  | Channel | Typical CPC | Beginner start |
  |---|---|---|
  | Meesho Ads | ~₹3–7 | ₹200–300/day on 2–3 best catalogs |
  | Flipkart Ads | ~₹9–18 | ₹300–500/day, only on products with ≥10 reviews |
  | Amazon Sponsored Products | ~₹12–35 | ₹300–500/day, auto campaign 2 weeks → move winning keywords to manual |
  | Instagram/Meta | varies | Only after marketplace works; use for your own brand page/Reels, not direct marketplace links at first |
  Rule the app enforces: **never spend more per order than your break-even ad cost** (from the calculator). Start with ~10% of expected revenue as ad budget in month 1, cut anything above break-even ACoS after 7–14 days.
- **Daily routine for a 12-hour seller**: orders/dispatch (morning), returns check, ads check (10 min), 1 new listing/day, supplier calls, content shoot day once a week.
- **Supplier sourcing**: where beginners actually buy — local wholesale markets (Surat for sarees, Jaipur for kurtis/jewellery, Delhi Sadar Bazaar, Mumbai Crawford), IndiaMART, Udaan. App gives a checklist (samples, GST bill, MOQ, return policy) — **no endorsements**.

---

## 6b. Feature 6 — Platform reports (Amazon, Flipkart, Meesho)

Decision (15 Dec 2026): the app must read the sellers' **own reports from all three platforms**. This is how the app moves from estimates to real numbers.

**Which reports:**
| Report type | What the app gets from it |
|---|---|
| Orders report | Every order: product/SKU, date, price, COD or prepaid, delivery pincode/state, status |
| Returns + RTO report | Which orders came back as RTO vs customer return, and the return reason |
| Payment / settlement report | What the platform actually paid and every fee it deducted (commission, closing fee, shipping, GST on fees, TCS, TDS, penalties) |

**What the app calculates from them:**
- Real RTO %, return % and COD share per product, category, state and month
- Real profit per order, using actual deducted fees instead of the rate card
- **Fee check:** expected fee (from our rate card) vs fee actually charged. Mismatches, especially wrong weight slabs, are flagged so you can raise a claim with the platform
- Product score switches from "estimate" to "your real data" once a product has about 50 orders

**How the reports get into the app:**
| Platform | Phase 2: manual upload (download from seller panel → upload to app) | Phase 3: automatic pull |
|---|---|---|
| Amazon | ✅ | ✅ Official SP-API (Reports + Finances APIs), seller authorizes once |
| Flipkart | ✅ | ✅ Official Seller API v3 (orders, returns, reports), seller creates self-access app keys |
| Meesho | ✅ | ❌ No public API; manual upload only (or via partners like Unicommerce) |

**Privacy:** reports contain buyer names, phone numbers and addresses. The app reads the file on the phone/computer, keeps only what it needs (order ID, SKU, state/pincode zone, status, amounts) and throws away personal data before anything is saved.

**What you must do (you haven't started selling yet):** the parser needs **real sample files** to be built correctly, because each platform's columns are different and change from time to time. As soon as you (or a seller friend) have even a few orders, download one of each report from each platform. Remove buyer names, phones and addresses, and put the files in `tests/fixtures/<platform>/`. Until then, the agent builds the parsers from a column-mapping file (`src/data/report-formats/*.json`) that you can update without changing code.

---

## 6c. Feature 7 — Competitor & market research (best sellers in your category)

Request (15 Dec 2026): for each product, see who the top sellers are, what they sell in that category, their prices, ratings and reviews, so you understand competition, buyer behavior and the market.

**Honest reality first:**
- None of the three platforms gives **competitors' sales numbers, RTO or profit** to anyone. Any tool that shows "this seller sells 3,000/month" is **guessing** from rank and reviews.
- **Automatic scraping** of Amazon/Flipkart/Meesho search and best-seller pages breaks their terms of use, gets blocked, and can put your seller account at risk. The app won't do it.
- What **is** allowed: official Amazon APIs (for a registered seller), and **you looking at the pages yourself**, with the app helping you record and analyze what you see.

**What the app will do, per platform:**
| Data | Amazon | Flipkart | Meesho |
|---|---|---|---|
| Top products in a category, with price, rating, review count | ✅ Phase 3: official SP-API. Catalog Items API gives **sales rank** per product ([docs](https://developer-docs.amazon.com/sp-api/docs/catalog-items-api-v2022-04-01-reference)), and the Product Pricing API gives **competing offers and lowest prices** ([docs](https://developer-docs.amazon.com/sp-api/docs/product-pricing-api-v0-reference)). Rate limits are low (about 0.5 requests/sec), so it suits tracking 20–50 products, not the whole site | ✍️ Assisted manual capture (below) | ✍️ Assisted manual capture (below) |
| Who the sellers are, how many sellers per product | ✅ Pricing API (offers per ASIN) | ✍️ Manual | ✍️ Manual |
| Top search terms buyers use | ⚠️ Only with Amazon Brand Analytics, which needs Brand Registry (your own trademark) | ❌ | ❌ |
| Real sales volume of competitors | ❌ Estimate only (from rank) | ❌ | ❌ |

**Assisted manual capture (works for all three, Phase 2):**
1. You search your product on the platform (for example "cotton kurti women") and look at the top 10–20 results, as any buyer would.
2. In the app you add each competitor listing: paste the link or upload a **screenshot of the search page**. AI reads the screenshot and fills in title, price, MRP/discount, rating, review count and badges ("Bestseller", "Assured", "Free delivery"). You check and fix the values. This is you saving what you can already see. No bot visits the site.
3. Optional: paste 20–50 competitor reviews (especially 1–3 star). AI groups them into **what buyers love** and **what buyers complain about** (size runs small, color different, thin fabric, late delivery). That tells you buyer behavior and what to fix in your own product and photos, which also lowers your RTO and returns.
4. The app saves each capture with a date, so a re-check after 2–4 weeks shows **price and review movement** (who is growing, who dropped price).

**What you get on the "Market" screen for a product:**
- Price map: where the top sellers price (cheapest / typical / premium) next to **your profit at each price point** on each platform (using the calculator)
- Review strength: how many reviews the top 10 have. A rough "how hard to compete" score, labeled as an estimate
- Listing quality of top sellers: image count, video yes/no, size chart yes/no, so you know the bar to beat
- Gaps: complaints nobody solves, price bands nobody fills, missing sizes/colors
- Top sellers list per category (from what you captured, plus Amazon API data in Phase 3)
- Season check: Google Trends interest + the festival calendar

**Paid third-party tools:** tools like SellerApp say they cover Amazon India and Flipkart ([SellerApp Flipkart](https://www.sellerapp.com/new/flipkart)). Their sales numbers are estimates too. Try one for a month during the test and compare it with what you capture by hand before paying long-term. Don't build the app around them.

---

## 7. What is possible vs not possible

| ✅ Possible | ❌ Not possible / not allowed |
|---|---|
| Accurate profit calc from a maintained rate card + seller overrides | Automatically always-correct fees for every seller (rate cards are seller-specific, change without notice) |
| Category-level RTO/COD estimates with sources | True RTO % for a specific product before you sell it |
| The seller's **own** RTO/returns from their uploaded reports | Competitors' sales/RTO/COD data |
| Amazon fee estimates via SP-API (seller authorises, Phase 3) | Scraping Amazon/Flipkart/Meesho listings, prices, reviews (against ToS; Amazon/Flipkart actively block; legal + account risk) |
| Flipkart order/listing data via official Seller API (seller's own) | A Meesho public API (only via approved partners) |
| Google Trends via manual check or Trends API (alpha, apply) | Exact monthly search volume on marketplaces (only in paid tools / brand analytics) |
| Festival/sale calendar | Guaranteed demand predictions |
| Explaining GST/TCS/TDS rules | Giving legal/tax advice (always "consult a CA") |

---

## 8. Tech stack (recommended — keep it simple, cheap)

- **Frontend:** Next.js (or Vite + React) as a **PWA** — installable, works offline for the calculator. Tailwind for styling. US English only (no translation layer needed).
- **Calculator logic:** pure TypeScript functions + **unit tests** for every fee rule (this is where accuracy lives). Rate cards as versioned JSON in the repo.
- **Backend (Phase 2+):** Supabase (Postgres + login with phone OTP/Google + storage). Free tier is enough at start.
- **Hosting:** Vercel or Cloudflare Pages (free tier).
- **Charts:** Recharts (waterfall + side-by-side bars).
- **File parsing:** SheetJS to read platform payment/order reports in the browser (data stays on phone unless the user opts in).
- **AI (Phase 2):** Claude API for listing copy, shot-list suggestions and "explain my profit in plain English". Keep AI out of the fee math — math must be deterministic.
- **Payments (Phase 3):** Razorpay subscriptions (UPI autopay).
- **Analytics:** privacy-friendly (Plausible/Umami) — no selling user data.

---

## 9. Extra features worth adding

1. **Target-price solver** (price for ₹X profit) — Phase 1.
2. **Break-even ROAS / max CPC** — Phase 1.
3. **Price-band and GST-threshold warnings** — Phase 1.
4. **Shipping slab optimiser**: "Cut 30 g of packaging and you drop a slab, saving ₹X per order."
5. **COD vs prepaid toggle**: shows how profit changes if RTO doubles on COD.
6. **Settlement checker**: upload payment report → find over-charged weight/fees.
7. **Bundle/combo calculator** (pack of 2/3 often beats single on Meesho because shipping is shared).
8. **GST registration guide + document checklist**.
9. **Supplier comparison sheet** (cost, MOQ, delivery days, quality notes).
10. **Festival stock alerts** via push notification (PWA supports it).
11. **Inventory & cash-flow**: when will settlements arrive vs when supplier must be paid (sellers run out of cash, not profit).
12. **Plain-English "why am I losing money?" explainer** powered by the calculator output.

---

## 10. Roadmap

**Phase 0 — Validate (1–2 weeks):** Make one YouTube video/Short on "₹499 ka product, haath me kitna aata hai?" with a Google Sheet calculator. Measure comments/downloads. Collect 50 sellers on a WhatsApp list. Verify each platform's current rate card from real seller accounts (borrow a seller's dashboard screenshots).

**Phase 1 — MVP (4–6 weeks):**
- 3-platform profit calculator (simple + advanced), waterfall chart, "rates last checked" date.
- Target price + break-even ROAS + price-band warnings.
- Category RTO/COD estimate (with sources), basic product score.
- Festival calendar (static).
- PWA, offline, US English, no login needed. Save products locally on phone.

**Phase 2 — Useful daily tool (6–8 weeks):**
- Login, save products in cloud, compare many products.
- **Market research (all three):** competitor capture by link/screenshot + AI review analysis + price map (section 6c).
- **Platform reports (all three):** upload Orders, Returns/RTO and Payment reports from Amazon, Flipkart and Meesho → real RTO %, real fees, fee-mismatch check (see section 6b).
- Listing content advisor (rule engine + AI copy).
- Beginner guide, GST guide, ads planner.
- Push alerts for festivals and **fee changes**.

**Phase 3 — Pro (2–3 months):**
- Amazon SP-API connection (real fee estimates, real orders). Requires registering as an SP-API developer with Amazon.
- Automatic report pull for Amazon (SP-API) and Flipkart (Seller API). Meesho stays manual upload.
- Amazon competitor tracking via SP-API (sales rank + competing offers) for a saved watch-list of products.
- Flipkart Seller API connection.
- Settlement reconciler, cash-flow planner.
- Anonymised crowd RTO dataset (opt-in).
- Razorpay paid plan.

---

## 11. Monetisation — parked until after the one-month test

Decision (15 Dec 2026): money is secondary. Run the app free for one month with you and your coworker (and a few test sellers), then decide. Ideas for later:

1. **Freemium** (recommended): calculator free forever (growth via YouTube), **Pro ₹99–₹199/month** for unlimited saved products, report upload, settlement checker, alerts.
2. **Affiliate**: packaging suppliers, label printers, Shiprocket-type logistics, GST/CA services, photo tools — disclosed clearly.
3. **Courses / templates**: "First 100 orders" course + the app as a bonus — fits Skill 365 well.
4. **Sponsorships later** from seller-service companies (only after trust is built; never let a sponsor change the calculator).

Avoid: selling user data, showing "fake guaranteed winning products".

---

## 12. Risks

- **Wrong fee = lost trust.** Mitigation: dated rate cards, source links, seller override, tests, monthly review.
- **Platforms change rules overnight** (esp. before festive season). Mitigation: change-watch task + push alert to users.
- **Tax rules** (TCS/TDS rates, Income-tax Act 2025 renumbering 194-O, GST rates) — keep a "tax rules" file with sources; show "not tax advice".
- **Competition:** many single-platform calculators exist (e.g. [listiq](https://listiq.in/tools/flipkart-fee-calculator), [swcybernetics](https://swcybernetics.in/resources/flipkart-fee-calculator)). Your edge: 3-platform side-by-side + RTO-aware profit + GST credit + all three platforms kept accurate + your YouTube audience.
- **Data privacy:** order reports contain buyer names/addresses → parse on the phone by default; strip personal data before any upload (DPDP Act 2023).

---

## 13. Building it in Google Antigravity

You will build this in Antigravity, not Claude. Everything you need is in **[ANTIGRAVITY_PROMPT.md](ANTIGRAVITY_PROMPT.md)**:
- the **folder structure** to set up (key idea: fee math in `src/engine/`, fee numbers in `src/data/rates/*.json`, tests in `tests/`),
- **three prompts**, one per phase, to paste one at a time,
- the rule that the agent **must not invent fee numbers**. It creates placeholder rate cards, and you fill in numbers you checked in real seller accounts.

What you do yourself before Phase 1 goes live: open seller accounts (or use a friend's) on Meesho, Flipkart and Amazon, take screenshots of the current rate cards, and fill the three JSON files. That one job decides whether the app is trusted.

---

## 14. Decisions (made 15 Dec 2026)

1. **Platforms:** Amazon, Flipkart and Meesho must **all three be accurate** from Phase 1. The business hasn't started yet, so you need to be ready for whichever platform you pick.
2. **Who checks fees:** you and your coworker, **monthly**, plus an extra check right before big sale events (Sep–Oct) and whenever a platform emails sellers about fee changes. Suggested split: one of you checks, the other cross-checks. Both of you sign off before a new rate-card file goes live.
3. **Money:** parked. Free for a one-month test, then decide.
4. **Language:** US English only.
5. **App type:** PWA first; Play Store wrapper only if needed later.
6. **Opt-in crowd RTO data:** **parked.** It only makes sense after there are real users with real orders (see "What is opt-in crowd data?" below). For now the app uses (a) category estimates with sources and (b) your own order reports once you start selling.

### What is "opt-in crowd RTO data"?
- Nobody types RTO numbers by hand. Every seller panel (Amazon, Flipkart, Meesho) lets you **download an order report** (Excel/CSV). For each order it says: delivered, RTO, or customer return, and COD or prepaid.
- **Step 1 (planned for Phase 2):** a seller uploads their own report, and the app calculates **their own** real RTO % per product. This is just for them.
- **Step 2 (the "opt-in" idea, parked):** a seller ticks a box: "Share my numbers anonymously." The app keeps only counts, like "Kurti · North-East · COD · 100 shipped · 32 RTO", with no buyer names, phone numbers or addresses. Pooled across many sellers, this gives better category RTO estimates than blog numbers.
- For now it's just you and your coworker, so Step 2 adds nothing yet. Step 1 becomes useful as soon as you have about 50 orders.

---

## Sources (main)
- Amazon: [Zero referral fee press release, Mar 2026](https://press.aboutamazon.com/in/2026/3/amazon-announces-zero-referral-fees-on-over-12-5-crore-products-sellers-to-save-up-to-70-in-fees) · [Fee cut details](https://www.aboutamazon.in/news/small-business/amazon-seller-fee-reduction-zero-referral-march-2026) · [Shipping cut](https://www.aboutamazon.in/news/small-business/amazon-highest-ever-selling-fees-cut) · [Official fee schedule](https://sell.amazon.in/fees-and-pricing/fee-schedule) · [Fee timeline (secondary)](https://blooprint.in/blog/amazon-fee-changes-2026-india/) · [SP-API Product Fees](https://developer-docs.amazon.com/sp-api/docs/product-fees-api)
- Flipkart: [Seller API docs](https://seller.flipkart.com/api-docs/FMSAPI.html) · [Commission table (secondary)](https://swcybernetics.in/knowledge-base/flipkart-commission-rates-seller-fees-2026) · [Rate card explainer](https://blooprint.in/blog/flipkart-seller-fees-explained/) · [Aug 2026 fee/penalty changes](https://yourstory.com/2026/08/amazon-flipkart-restructure-seller-fees-penalties-ahead-of-festival-season)
- Meesho: [Fees 2026](https://swcybernetics.in/guides/meesho-fee-structure-2026) · [Charges & RTO](https://complylocal.com/blog/meesho-seller-charges/) · [0% commission explained](https://www.ecomvanshika.com/blog/meesho-seller-fees-explained) · [Unicommerce integration](https://support.unicommerce.com/index.php/knowledge-base/integration-with-meesho/)
- Tax: [Income Tax Dept 194-O](https://incometaxindia.gov.in/w/section-194-o-6) · [TCS under GST](https://www.taxmann.com/post/blog/what-is-tcs-tax-collected-at-source-under-gst/) · [GST 2.0 PIB doc](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/sep/doc202595629301.pdf) · [E-com GST registration](https://themunim.com/blog/ecommerce-gst-registration/)
- RTO/COD: [ClickPost RTO stats 2026](https://www.clickpost.ai/blog/ecommerce-rto-statistics-india) · [Base RTO by category](https://base.com/en-IN/blog/rto-rate-by-product-category-india/) · [Base COD returns report](https://base.com/en-IN/blog/cod-return-rates-by-product-category-in-india-2026-report/) · [Lokally RTO stats](https://getlokally.com/blog/india-ecommerce-rto-statistics-2025)
- Demand/season: [Google Trends API alpha](https://developers.google.com/search/apis/trends) · [Big Billion Days 2026](https://www.digit.in/news/general/flipkart-big-billion-days-2026-date-offers-and-more-details.html) · [Great Indian Festival 2026](https://www.fonearena.com/blog/492788/amazon-great-indian-festival-2026-date.html/amp)
- Images & ads: [Amazon India photo guide](https://sell.amazon.in/seller-blog/how-to-do-product-photography-for-amazon) · [India photo requirements 2026](https://getkoro.app/blog/product-photography-requirements-for-indian-d2c-brands-e-commerce-sellers-2026) · [Marketplace ads in India](https://www.gonukkad.com/blog/are-marketplace-ads-worth-it-in-india) · [Amazon ads pricing India 2026](https://upgrowth.in/amazon-ads-pricing-india-2026/)

> Most fee figures come from third-party blogs because official rate cards sit behind seller logins or are published as images. **Before Phase 1 ships, every number must be checked inside a real seller account on each platform.**
