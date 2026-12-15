# EcomCalc — Indian Seller Profit & Product-Risk PWA (Phase 1 MVP)

Mobile-first, offline-ready Progressive Web App for new Indian e-commerce sellers on **Amazon.in**, **Flipkart**, and **Meesho**.

## Key Features (Phase 1)

- **3-Platform Profit Calculator** (`/`): Side-by-side real profit, cash in bank, GST input tax credit, net GST payable + carried-forward credit, chargeable/volumetric weight, expected RTO & customer-return costs, recoverable TCS (0.5%) + TDS (0.1%), break-even ROAS, and Recharts waterfall breakdown.
- **Target-Price Solver & Smart Warnings**: Ascending price search across fee-band jumps, plus alerts for zero-commission band edges, the apparel/footwear ₹2,500 GST jump (5% → 18%), and 1-slab-away shipping savings.
- **Product Risk Score** (`/score/`): Transparent 100-point score split into 6 visible sub-scores (`35/15/10/10/20/10`) with category benchmark sources.
- **Seasonality Calendar** (`/calendar/`): 12-month Indian festival & marketplace sale calendar with 6–8 week stock-up reminders.
- **Local Save & Compare** (`/compare/`): Saved directly on the device in IndexedDB (`idb-keyval`), no backend or login required.
- **Plain-English Guide** (`/guide/`): Simple explainers for TCS, TDS, RTO, ITC, and GST enrolment rules.

## Commands

```bash
npm install      # install dependencies
npm run dev      # start local dev server
npm test         # run Vitest unit tests (src/engine/)
npx tsc --noEmit # strict TypeScript check
npm run lint     # ESLint check
npm run build    # static export build to out/
```

## Updating Marketplace Fees

Rate cards live in `src/data/rates/<platform>/<YYYY-MM-DD>.json`. See [`docs/RATE_CARD_GUIDE.md`](docs/RATE_CARD_GUIDE.md) for how to replace placeholder rates with verified seller dashboard numbers.
