# Renewly

Never get charged for something you forgot again.

Renewly is a mobile-first subscription tracker for everyday people. It remembers what you pay for, warns you before the next charge, and keeps a link to each service's cancel page. There is no account and no bank connection. The list stays on your device.

## Run it

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:38471](http://127.0.0.1:38471).

```bash
npm test
npm run lint
npm run build
npm start
```

`npm start` runs the production server at [http://127.0.0.1:3000](http://127.0.0.1:3000). Pushing `main` deploys that same Next.js build. The service worker and manifest are part of the production app, so install and offline use the hosted HTTPS site.

## What you can do

- Add, edit, and delete subscriptions: name, price, weekly/monthly/yearly/custom cycle, next charge date, category, notes, and an optional free-trial end date.
- Start from popular services. Each preset fills the name and a link to that service's official cancel or manage page. Prices are typical U.S. rates — change them to match your bill.
- See monthly and yearly spend, upcoming renewals, charges in the next 7 days, and trials that are ending.
- Get an in-app warning a few days before each charge. The lead time is yours to set (1, 2, 3, 5, 7, or 14 days). Browser notifications are optional and fire when you open Renewly; some Android browsers can also check in the background.
- Dates that have already passed roll forward to the next charge.
- Open a service's cancel page in one tap, then mark it canceled. Canceled subscriptions count toward money saved per year.
- Export and import a JSON backup.
- Install it on a phone home screen. The app works offline after the first visit.

## Privacy

Renewly stores everything in this browser (`localStorage`, plus a small IndexedDB copy so a background check can read it). Clearing site data deletes the list. Export a backup first if you want to keep it.
