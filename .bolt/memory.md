# Project memory

## Product intent & audience

- App: **Reine des Gâteaux / ملكة الحلويات** — management system for a workshop producing and distributing traditional Algerian sweets wholesale (shops, cafés, customers).
- Targets iPhone and Windows; bilingual Arabic/French with instant switching; Arabic RTL, French LTR. Currency is DA (Western digits used in practice).
- Core flow: purchases → raw-materials stock → production (recipe-driven) → finished-goods stock → sales → treasury; plus customers/debts, employees (daily wage + box-based overtime + attendance-based monthly wage), reports, settings/backup.
- Direct sales from finished-goods stock (walk-in customer, immediate stock deduction + treasury update) with inline **new-customer registration** inside the direct-sale modal (name + phone; auto-selects the created customer).
- Each product linked to a responsible worker (العامل المسؤول), shown on product cards.
- Access gated by a security code on every app launch; changeable in Settings.
- **Truck/distribution feature (in progress)**: tables for truck loading, sales from truck, and returns exist in the database and backup; the truck page UI + nav entry are **not built yet** — user must ask to "complete the truck page" in a next message.

## Brand personality & voice

- Professional, practical, workshop-oriented; polished and modern but not decorative.
- Arabic-first tone; bilingual labels throughout.

## Visual design & UX direction

- Dashboard with clickable summary tiles leading to 12 independent sections; quick stats plus low-stock and outstanding-debt alerts. Sidebar shows alert badges; treasury details on dedicated page only.
- Treasury page shows value cards alongside cash balance: raw-materials stock value (qty × avg cost) and finished-goods stock value.
- Mobile UX: modals fit actual viewport height with safe-area padding above iPhone home bar; forms inside modals scroll vertically; 16px input font-size to prevent Safari auto-zoom. Field placement in modals is a recurring pain point — keep verifying on small screens.
- Motion/interaction pattern the user values: **smooth fade-out deletion** (sales log cards disappear with a soft fade after confirmation) — apply similar fluid transitions to destructive/list updates.
- Settings flows give **instant feedback**: "حفظ ✓" indicator on save, button disabled when field empty.
- Product and site logos support device image upload with preview + removal, stored in Supabase.
- Vite + React, Tailwind, lucide-react icons, `@/` alias per `.bolt/prompt`.

## Decisions, constraints & rationale

- **Storage: Supabase** (migrated from local PGlite after data-persistence/startup failures). All data tied to account, survives reinstall. App requires internet; offline requirement effectively dropped. Images uploaded from device stored in a Supabase store.
- **Security code gate**: lock screen on app open requires a code (secret never stored in memory); changeable in Settings "رمز الدخول". Entered per session, not persistent login.
- **Sale timestamps**: every sale (log-based and direct) records the time automatically; shown in the sales log and printed invoice; manual time entry allowed when creating a sale from the log.
- **Employees — attendance & monthly wage**: attendance table lives in the Employees page (auto-mark on production, manual registration, full log with source + delete). Monthly wage = attended days × daily wage, plus overtime (عدد العلب × أجر العلبة); paid/remaining auto-update on payments; payment modal pre-fills remaining.
- **Treasury stock valuation**: finished-goods stock value computed at **wholesale selling price**, with cost value shown beneath; raw-materials value = qty × avg cost.
- **Printing — 3 formats**: every invoice (customer sale + direct sale) prompts for **58mm**, **80mm** (thermal, compact lines) or **A4** (full table). Invoice includes logo, number, date (+time), customer, product table, total/paid/remaining; AR/FR; browser print dialog.
- Automation: purchase → material stock up, avg cost update, treasury down; production → recipe-based material deduction, finished-goods up; sale/direct sale → finished-goods down, revenue to treasury. Sale deletion reverses stock + treasury.
- Recipes: per-product, editable, computes recipe and per-unit cost.
- Products: AR/FR names, image upload, wholesale price, cost, margin, stock, min-stock, unit, active/paused, responsible worker; full CRUD + search.
- Settings: logo upload, backup export/import (includes truck + attendance tables), full wipe; name/code changes have smoothed save flow.
- Reports: revenue/costs/net profit by period + top sellers.

## Open questions & assumptions

- **Truck page pending**: load, sell-from-truck, and returns flows need full UI + navigation; DB ready. Build on user's next request.
- **PWA install requested, not done**: user wants a final URL and installable app (manifest + install setup).
- Print layout margins/fonts may need tuning after user tests 58mm/80mm/A4 on her actual printers.
- Invoice branding (shop address/phone) proposed, unconfirmed.
- Card layout for wide tables (raw materials, purchases, treasury) on small screens proposed, not confirmed.
- Currency digit style (Arabic-Indic vs Western) unconfirmed; DA confirmed as currency.
- How box-overtime pay interacts with daily wage on non-attended days still unclear.
- Supabase auth/RLS assumed correctly set up.