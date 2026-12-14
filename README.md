# NiPay demo

An interactive demo of NiPay for presentations, bank and investor meetings, and shopkeeper testing.
It shows a shop's pay code, restock credit that covers the gap when the shop pays a supplier, and repayment from 10% of every sale.

**Everything in this app is made up: people, shops, balances and figures. It is a simulation, not traction.**

## What's in it

| Screen | URL | Who it's for |
|---|---|---|
| Home | `#/` | Pick a shop to present, or open a test shop |
| Presenter panel | `#/present/<id>?p=aline` | Your laptop: sliders, fast-forward, live flow, chart, audience QR code |
| Shop app | `#/shop/<id>` | Phones: balance, pay code, restock credit, pay supplier, activity (English / Kinyarwanda) |
| USSD phone | `#/ussd/<id>` | Shows the feature-phone version (`*000#` is a placeholder code) |
| Live flow | `#/flow/<id>` | Full-screen animation of money moving between customers, shop, supplier, household and bank |

Phones that open a shop link follow the presenter's screen every 3 seconds.

## Install on a phone (free, no app store)

- **Android (Chrome):** open https://nipay-demo.vercel.app, then tap ⋮ → **Install app** (or **Add to Home screen**).
- **iPhone (Safari):** open the link, tap Share → **Add to Home Screen**.

After the first visit, the app opens even without internet. Saving shops to the cloud still needs a connection.

## The rules it runs on

They come from the NiPay Master Document (December 2026) and live in `src/engine/rules.ts`:

- 5% a month simple interest (the BNR cap), with no fees
- 10% of every code payment repays restock credit automatically, and the oldest draw is cleared first
- 60 days of NiPay sales before any credit is offered
- The limit is sized from cautious (25th-percentile) daily sales so a draw clears in about 90 days. A steadiness factor is applied and never goes below 0.60
- New draws pause if credit would take more than 120 days to clear
- Interest on a draw never exceeds 12% of the amount drawn

This is a **demo engine in TypeScript**. The real credit engine will be in Python and follows the NiPay Credit Algorithms document.

## Run it

```bash
npm install
npm run dev        # local
npm test           # engine tests
npm run build      # site for Vercel (dist/)
```

## Saving (the simple backend)

- With no settings, shops are saved in the browser on that device.
- To share shops across phones and laptops, create a Supabase project and run `supabase/migrations/0001_demo_shops.sql`. Then set these in Vercel:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY` (the publishable key)

The table holds demo data only. Never put real names, phone numbers, ID numbers or real merchant data in it: the servers are outside Rwanda (Law 058/2021), and anyone with a link can edit a demo shop.

## Hosting

This runs on Vercel's free (Hobby) plan for now. Vercel's terms say Hobby is for non-commercial personal use only, so move to a plan that allows business use before any real launch.
