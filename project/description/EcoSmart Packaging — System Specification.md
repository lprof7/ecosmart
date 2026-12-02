# EcoSmart Packaging — System Specification

*Implementation brief for an AI coding agent. Version 1.0. Owner: Aicha Boukhobza (Founder).*

## 0. How to use this document

Build exactly what is described here. Where something is marked **\[ASSUMPTION\]**, implement the stated default and keep it easy to change. Where something is marked **\[OUT OF SCOPE\]**, do not build it, but do not block it either (keep the extension point). Prefer simple, readable code over clever code. Work in the phases listed in section 14 and keep every phase deployable.

## 1. Product overview

EcoSmart Packaging is a SaaS platform for **B2B food producers** (mainly Algerian SMEs) that sell products in smart biodegradable packaging (kraft with a PLA window). Each pack carries:

1. A **colour freshness indicator** (natural pigment reacting to pH and humidity) surrounded by a **printed reference ring** of three swatches: green, yellow, red.
2. A **QR code** that identifies the product batch.

The consumer scans the QR code (free, no account), **photographs the indicator**, and the app determines the freshness status from its colour. The result is sent to the platform together with the QR identity. When enough independent red reports accumulate on a batch, the producer receives a **critical alert**. The platform also gives producers stock/batch management, analytics, logistics tracking, and an expiry alert three days before the expiry date. An admin manages accounts and monthly subscriptions.

**Goals:** reduce food waste, give transparency and traceability, promote local Algerian products.

### 1.1 Actors

| Actor | Auth | Purpose |
| --- | --- | --- |
| Admin (SaaS admin) | Firebase Auth, role `admin` | Manages the whole platform |
| Producer | Firebase Auth, role `producer` | Manages products, batches, alerts, analytics |
| Consumer | **None** (anonymous) | Scans QR, photographs indicator, reads product info |
| System | Internal jobs | Analyses reports, raises alerts, sends notifications |

### 1.2 Freshness statuses (single source of truth)

| Status | Colour | Meaning (shown to consumer) |
| --- | --- | --- |
| `green` | Green | Fresh and stable |
| `yellow` | Yellow | Consume soon |
| `red` | Red | Deteriorated or quality risk — do not consume |
| `inconclusive` | Grey | Photo could not be analysed (internal only; triggers manual fallback) |

## 2. Global decisions and constraints

- **Free-only infrastructure.** No paid service may be required to run the project. Respect free-tier limits (see 12.3).
- **Languages:** Arabic (RTL), French, English. Every user-facing string is translated; product content entered by producers is stored per language.
- **No geolocation.** Never request or store consumer location. The QR code alone carries identity. "Active geographic zones" analytics are derived from the **batch destination** that the producer records, not from scans.
- **No consumer accounts and no personal data.** A random `deviceId` (generated in the browser) is stored only hashed and only to avoid duplicate reports.
- **TypeScript everywhere** \[ASSUMPTION\], Node 20+, ESLint + Prettier, strict mode.
- **Mobile-first.** The consumer system is a **PWA** opened from the phone camera's QR scan (no store install needed).
- **Dates** are stored as Firestore Timestamps (UTC) and displayed in the user's locale. Currency: DZD.
- **Out of scope \[OUT OF SCOPE\]:** SMS/WhatsApp/phone-call alerts, online payment gateway, IoT sensors, Vitsab Freshtag TTI integration, consumer accounts, geolocation. Keep extension points: `NotificationChannel` interface (4.5), `indicatorType` field on batches (7.3).

## 3. Technology stack

| Area | Choice |
| --- | --- |
| Frontend | React 18, Vite, TypeScript, React Router, TanStack Query (server state), Zustand (tiny global UI/auth state), react-hook-form + zod, Tailwind CSS (use logical utilities such as `ms-`, `ps-`, `text-start` for RTL), Recharts, `react-i18next`, `qrcode` (render QR), `vite-plugin-pwa`, Firebase Web SDK (Auth + Firestore **read-only listeners** + FCM) |
| Backend | Node 20, Express, TypeScript, zod validation, `firebase-admin`, `pino` logging, `helmet`, `cors`, `express-rate-limit`, `imagekit` SDK, `nodemailer` (or any SMTP), vitest + supertest |
| Database | Cloud Firestore (Spark plan) |
| Auth | Firebase Authentication, email + password, custom claims for roles |
| Images | ImageKit (product images, logos, optional red-scan photos) |
| Push | Firebase Cloud Messaging (web push) |
| Frontend hosting | Firebase Hosting (SPA rewrite to `index.html`) |
| Backend hosting | SnapDeploy (Docker container). Verify its current free limits before launch. |
| Scheduler | External free scheduler (GitHub Actions cron or cron-job.org) calling protected job endpoints |

## 4. Backend architecture

### 4.1 Principles

- **Layered architecture, organised by service.** Each service is a self-contained folder with the same layers.
- **Layers inside a service:** `routes` → `controller` → `service` → `repository` (+ `schema` for zod DTOs, `types`).
  - *Routes*: URL, middleware chain, binds controller methods.
  - *Controller*: parse and validate request, call exactly one service method, shape the HTTP response. No business logic. No database access.
  - *Service*: business rules, orchestration, transactions, authorisation checks that depend on data. Calls its own repository and **other services' service layer** (never another service's repository).
  - *Repository*: the only place that touches Firestore or ImageKit. Returns plain domain objects.
- **The backend is the only writer.** The browser never writes to Firestore (see rules in 10.2). Firestore listeners in the browser are read-only and scoped to the producer's own data.
- **Stateless container.** No local files, no in-memory state that matters, no in-process cron (the host may sleep). Scheduled work is triggered by HTTP job endpoints.
- **Errors:** throw typed `AppError(code, httpStatus, messageKey)`; one central error middleware returns `{ error: { code, message } }`. Messages are keys the frontend translates.
- **Responses:** JSON, camelCase, ISO-8601 dates, cursor pagination (`?limit=&cursor=`) on every list endpoint (max limit 50).
- **API base path:** `/api/v1`.

### 4.2 Folder structure

```
backend/
  Dockerfile  .env.example  package.json  tsconfig.json
  src/
    server.ts            # bootstrap, graceful shutdown
    app.ts               # express app, middleware, route mounting
    config/              # env validation (zod), firebase, imagekit, mailer
    shared/
      middleware/        # authenticate, requireRole, requireActiveSubscription,
                         # jobSecret, rateLimit, validate, errorHandler
      errors/  utils/  logger/  types/
    services/
      auth/           producers/        subscriptions/    products/
      batches/        qr/               scans/            alerts/
      analytics/      logistics/        returns/          notifications/
      media/          support/          jobs/             audit/
      (each: *.routes.ts *.controller.ts *.service.ts *.repository.ts
             *.schema.ts *.types.ts *.test.ts)
```

### 4.3 Services and responsibilities

| Service | Responsibility |
| --- | --- |
| `auth` | Verify Firebase ID tokens, expose `/me`, set custom claims `{role, producerId}`, password-reset link generation |
| `producers` | Producer accounts (company profile, logo, settings such as alert threshold). Admin creates them; producer edits own profile/settings |
| `subscriptions` | Plan, status, period dates, manual payment records, suspension and reactivation |
| `products` | Product catalogue with multilingual content and images |
| `batches` | Batches/lots, stock quantity, expiry, destination, status; creates the QR via `qr` |
| `qr` | Generates unique opaque `qrId`, lookup `qrId → batch/product/producer`, activate/deactivate |
| `scans` | Public scan flow: receive freshness report, deduplicate, update counters, trigger alert evaluation |
| `alerts` | Alert lifecycle (open → acknowledged → resolved), alert rules, expiry alert generation |
| `analytics` | Aggregated statistics for producers and platform-level stats for admin |
| `logistics` | Shipment tracking steps and transport/storage condition logs |
| `returns` | Product return records and their effect on stock |
| `notifications` | In-app notifications, FCM web push, email; channel abstraction |
| `media` | ImageKit upload authentication, deletion, URL building |
| `support` | Support tickets and admin announcements/system notifications |
| `jobs` | Protected endpoints for scheduled work (expiry check, subscription check) |
| `audit` | Append-only audit log of sensitive actions |

### 4.4 Cross-cutting middleware

- `authenticate`: reads `Authorization: Bearer <Firebase ID token>`, verifies with Admin SDK, attaches `req.user = {uid, role, producerId}`.
- `requireRole('admin'|'producer')`.
- `requireActiveSubscription`: producer endpoints (except profile/support/read-only dashboard) return `403 SUBSCRIPTION_INACTIVE` when the subscription is `suspended`. **Public scan endpoints must keep working** for already printed QR codes even if the producer is suspended.
- **Tenant isolation:** `producerId` is **always taken from the verified token**, never from the request body or URL. Every repository query for producer data is filtered by `producerId`.
- `jobSecret`: checks header `X-Job-Secret` against env `JOB_SECRET` (constant-time compare).
- Rate limits: public endpoints 60 req/min/IP; scan submission 10 req/min/IP.

### 4.5 Notification channel abstraction

```ts
interface NotificationChannel {
  name: 'inapp' | 'push' | 'email';   // 'sms' | 'whatsapp' reserved, not implemented
  send(recipient: Recipient, payload: NotificationPayload): Promise<void>;
}
```

`NotificationService.notify(producerId, payload)` fans out to the channels enabled in the producer's settings. Failure of one channel must not fail the others. Payloads carry translation keys + params; the recipient's locale is used to render email text.

## 5. Backend API

All paths are under `/api/v1`. "P" = producer, "A" = admin.

### 5.1 Public (no auth)

| Method & path | Purpose |
| --- | --- |
| `GET /public/q/:qrId?lang=` | Product + batch data for the consumer page (localised): brand logo, product name, story, ingredients, allergens, nutrition, storage advice, certifications, origin, producer name, partner producers, batch lot number, production and expiry dates, `expired` flag. Returns `404` for unknown/inactive QR. **Never returns internal counters.** |
| `POST /public/q/:qrId/scans` | Submit a freshness report: `{ status: 'green'\|'yellow'\|'red', source: 'auto'\|'manual', confidence?: number, deviceId, photoUrl?, photoFileId? }`. Returns the status echo and a localised advice key. |
| `GET /public/media/auth` | ImageKit signature for anonymous **scan-photo** upload (folder `/scans`, rate limited, red results only, max 1 MB) |
| `GET /health` | `{ ok: true }` (also used to warm the container) |

### 5.2 Auth / profile

`GET /me` returns role, producerId, profile, subscription summary, locale. `PATCH /me` updates name, locale, push token.

### 5.3 Admin

| Endpoint | Purpose |
| --- | --- |
| `POST /admin/producers` | Create producer: Firebase user + `producers` doc + subscription + claims; sends password-setup email |
| `GET /admin/producers`, `GET/PATCH /admin/producers/:id` | List (filter by status), view, edit |
| `POST /admin/producers/:id/suspend`, `/reactivate` | Access control |
| `POST /admin/producers/:id/reset-password` | Send reset link |
| `GET/PUT /admin/subscriptions/:producerId` | View/change plan, period end, status |
| `POST /admin/payments`, `GET /admin/payments` | Record and list monthly payments (manual) |
| `GET /admin/stats` | Platform totals: producers, active subscriptions, batches, scans, alerts, revenue by month |
| `GET /admin/audit-logs` | Security/audit view |
| `GET /admin/tickets`, `PATCH /admin/tickets/:id`, `POST /admin/tickets/:id/messages` | Technical support |
| `POST /admin/announcements` | System notification to all or selected producers |

### 5.4 Producer

| Endpoint | Purpose |
| --- | --- |
| `GET/PATCH /producer/profile`, `GET/PATCH /producer/settings` | Company profile, logo, settings (`alertThreshold`, `manualReportWeight`, `expiryAlertDays`, enabled channels) |
| `GET/POST /producer/products`, `GET/PATCH/DELETE /producer/products/:id` | Product CRUD (soft delete) |
| `GET/POST /producer/batches`, `GET/PATCH /producer/batches/:id` | Batch CRUD; `POST` also creates the QR and returns `{ qrId, qrUrl }` |
| `POST /producer/batches/:id/recall` | Mark batch recalled (consumer sees a recall notice) |
| `GET /producer/batches/:id/report` | Counters, status distribution, timeline, alerts for the batch |
| `GET /producer/qr/:batchId` | Returns `{ qrId, qrUrl }` (the frontend renders the QR image and a print sheet) |
| `GET /producer/alerts`, `PATCH /producer/alerts/:id` | List; acknowledge/resolve with `actionTaken` |
| `GET /producer/analytics/overview`, `/products`, `/regions`, `/trust`, `/timeline` | Statistics (see section 9) |
| `GET/POST /producer/shipments`, `PATCH /producer/shipments/:id`, `POST /producer/shipments/:id/steps` | Logistics |
| `GET/POST /producer/returns` | Returns |
| `GET /producer/notifications`, `PATCH /producer/notifications/:id/read` | Notification centre |
| `GET/POST /producer/tickets`, `POST /producer/tickets/:id/messages` | Support |
| `GET /producer/media/auth` | ImageKit signature for product/logo upload (folder `/producers/{producerId}`) |
| `DELETE /producer/media/:fileId` | Delete an image (ownership verified) |

### 5.5 Internal jobs

`POST /internal/jobs/expiry-check` and `POST /internal/jobs/subscription-check`, protected by `X-Job-Secret`. Both must be **idempotent** (safe to call twice).

## 6. Firestore data model

All documents carry `createdAt`, `updatedAt`. IDs are Firestore auto-IDs unless stated. Every producer-owned document has `producerId`.

| Collection | Key fields |
| --- | --- |
| `users/{uid}` | `role`, `producerId?`, `name`, `email`, `locale`, `status`, `fcmTokens[]` |
| `producers/{producerId}` | `companyName`, `logo{url,fileId}`, `phone`, `address`, `wilaya`, `partnerProducers[]`, `settings{alertThreshold=3, manualReportWeight=0.5, expiryAlertDays=3, channels{inapp,push,email}}`, `subscription{plan, status: active\|past_due\|suspended, monthlyPriceDzd, currentPeriodEnd}` |
| `payments/{id}` | `producerId`, `amountDzd`, `periodMonth` (YYYY-MM), `paidAt`, `recordedBy`, `note` |
| `products/{id}` | `producerId`, `name{ar,fr,en}`, `story{ar,fr,en}`, `ingredients{ar,fr,en}[]`, `allergens[]` (controlled list), `nutrition{perHundred:{kcal,fat,sat,carbs,sugar,protein,salt}}`, `storageAdvice{ar,fr,en}`, `usageTips{ar,fr,en}`, `certifications[{name,issuer?}]`, `origin{wilaya,description}`, `images[{url,fileId}]`, `active` |
| `batches/{id}` | `producerId`, `productId`, `lotNumber`, `productionDate`, `expiryDate`, `quantityProduced`, `quantityInStock`, `destination{wilaya, pointOfSale?}[]`, `qrId`, `indicatorType='natural_ph_humidity'`, `status: active\|watch\|critical\|recalled\|expired`, `counters{green,yellow,red,inconclusive,manualRed}`, `alertScore`, `lastScanAt` |
| `qrCodes/{qrId}` | `batchId`, `productId`, `producerId`, `active` (doc ID = qrId, 12 chars, URL-safe random, non-sequential) |
| `scans/{id}` | `qrId`, `batchId`, `productId`, `producerId`, `status`, `source`, `confidence`, `deviceHash`, `countedAsReport`, `photo{url,fileId}?` |
| `alerts/{id}` | `producerId`, `batchId`, `type: critical_freshness\|expiry_soon\|logistics\|storage`, `severity`, `status: open\|acknowledged\|resolved`, `scoreAtTrigger`, `actionTaken?`, `resolvedAt?` |
| `returns/{id}` | `producerId`, `batchId`, `quantity`, `reason`, `returnedAt` |
| `shipments/{id}` | `producerId`, `batchId`, `status`, `steps[{place, at, temperatureC?, humidityPct?, note?}]` |
| `notifications/{id}` | `userId`, `producerId`, `type`, `titleKey`, `bodyKey`, `params`, `read` |
| `statsDaily/{producerId_YYYYMMDD}` | `producerId`, `date`, `totals{scans,green,yellow,red,inconclusive}`, `byProduct{productId:{scans,green,yellow,red}}`, `byWilaya{wilaya:{scans,red}}` |
| `tickets/{id}` | `producerId`, `subject`, `status`, `messages[]` |
| `auditLogs/{id}` | `actorUid`, `action`, `target`, `meta` |

**Required composite indexes** must be declared in `firestore.indexes.json` (e.g. `batches` by `producerId+expiryDate`, `alerts` by `producerId+status+createdAt`, `scans` by `batchId+createdAt`).

**Free-tier discipline:** never scan collections; always query by `producerId` with `limit`; analytics read `statsDaily` (updated incrementally on each scan with `FieldValue.increment`), not raw scans; use listeners only for alerts and notifications.

## 7. Core business logic

### 7.1 QR code

The QR encodes `https://<app-domain>/s/<qrId>`. **One QR per batch** (the batch references its product). The QR must resolve everything; the consumer app never needs any other input. Deactivating a batch (`recalled`) does not remove the QR, it changes what the consumer page shows.

### 7.2 Scan submission (`scans` service)

In one Firestore transaction:

1. Load `qrCodes/{qrId}`; reject if missing/inactive.
2. Hash `deviceId` (SHA-256 with server salt). Create the `scans` doc.
3. **Deduplication:** a device can count as a report **once per batch for red** (and once per 24 h for other statuses). Later scans are stored with `countedAsReport=false`.
4. Increment batch `counters` and today's `statsDaily` (only if counted).
5. Recompute `alertScore = autoRed + manualRed × manualReportWeight`.
6. If `alertScore >= producer.settings.alertThreshold` and the batch has no open `critical_freshness` alert → create the alert, set batch `status='critical'`, call `notifications.notify`.
7. If yellow reports reach the threshold → set batch `status='watch'` (no alert, in-app notification only).
8. If the batch is `expired` or past `expiryDate`, the consumer page shows an "expired" warning regardless of colour.

A single red is only a **signal** (counted); a **warning** requires the threshold. The threshold and manual weight are set by the producer in settings.

### 7.3 Indicator extensibility

`batch.indicatorType` is `natural_ph_humidity` now. Future types (e.g. TTI) must plug in as additional reference sets in the colour analyser (9.1) without changing the scan API.

### 7.4 Alerts

| Type | Trigger |
| --- | --- |
| `critical_freshness` | Weighted red score reaches threshold (7.2) |
| `expiry_soon` | `expiry-check` job: batches with stock > 0 and `expiryDate` within `expiryAlertDays` (default 3) days, one alert per batch |
| `logistics` / `storage` | Producer-entered shipment step with temperature/humidity outside limits configured per product \[ASSUMPTION: optional min/max fields on product\] |

Lifecycle: `open → acknowledged → resolved`. Resolving requires `actionTaken` (`withdrawn`, `price_reduced`, `checked_transport`, `checked_storage`, `false_alarm`, `other`). Resolving a `critical_freshness` alert with `false_alarm` resets the batch status to `active` and resets `alertScore`.

### 7.5 Jobs

- `expiry-check` (daily): create `expiry_soon` alerts (idempotent: skip if one exists), set batches past expiry to `expired`, delete scan photos older than 90 days \[ASSUMPTION\].
- `subscription-check` (daily): mark `past_due` when `currentPeriodEnd` passed; suspend after a grace period of 5 days \[ASSUMPTION\]; notify the producer and admin.

### 7.6 Subscription

Manual model: admin records a payment → `currentPeriodEnd` extended by one month → status `active`. No payment gateway.

## 8. Frontend architecture

### 8.1 Principles

- **Organised by system, then by feature.** Systems: `admin`, `producer`, `consumer`. Shared code lives in `core`. **A system must never import from another system**; shared logic is moved to `core`.
- **Feature-oriented:** every feature is a vertical slice that owns its pages, components, state, API calls and tests.
- **MVVM inside every feature:**
  - **Model** (`model/`): entities/types, zod schemas, mappers, and the **repository** (REST calls via the API client, and Firestore *read listeners* where realtime is needed). No React.
  - **ViewModel** (`viewmodel/`): custom hooks named `useXxxViewModel`. They hold UI state, call repositories (through TanStack Query), expose **derived state and action callbacks**. No JSX, no styling.
  - **View** (`view/`): React components and pages. Render what the ViewModel exposes and call its actions. **No fetching, no business logic.**
- Views are pure and easy to test; ViewModels are tested with `renderHook`; repositories are tested with mocked fetch.

### 8.2 Folder structure

```
frontend/
  index.html  vite.config.ts  firebase.json  .env.example
  src/
    app/                  # router, providers (Query, i18n, auth), layouts, route guards
    core/
      api/                # fetch client (adds ID token, retry, error mapping)
      firebase/           # app init, auth, firestore listener helpers, fcm
      auth/               # session store, login, route guards, role hooks
      i18n/               # i18n init, locales/{ar,fr,en}/*.json, RTL switch
      ui/                 # design-system components (Button, Card, Table, Modal, StatusBadge...)
      hooks/  utils/  types/
    systems/
      admin/
        features/  accounts/  subscriptions/  security-audit/  support/  platform-stats/
      producer/
        features/  products/  batches/  qr-codes/  inventory/  alerts/
                   analytics/  logistics/  returns/  settings/  notifications/  support/
      consumer/
        features/  qr-landing/  freshness-check/  freshness-result/
                   product-info/  traceability/  report-photo/
      each feature/
        view/  (pages/, components/)
        viewmodel/
        model/  (entities.ts, schemas.ts, mappers.ts, repository.ts)
        index.ts  (public API of the feature)
    welcome/              # language chooser + entry cards (Producer / Consumer / Admin)
```

### 8.3 Routing

| Route | System | Access |
| --- | --- | --- |
| `/` | welcome | Public: language selection, role entry cards |
| `/s/:qrId/*` | consumer | Public (this is the QR target) |
| `/login` | core/auth | Public |
| `/admin/*` | admin | role `admin` |
| `/producer/*` | producer | role `producer` |

Route guards read the role from custom claims; unauthorised access redirects to `/login`. Lazy-load each system (`React.lazy`) so the consumer bundle stays small.

### 8.4 Internationalisation and RTL

Language is selected on the welcome screen (and switchable anywhere), persisted in `localStorage`. Setting `ar` sets `<html dir="rtl" lang="ar">`. Use logical CSS properties only. Dates/numbers formatted with `Intl` using the active locale. Producer-entered content is shown in the active language with fallback order: active → `fr` → `en` → `ar`.

## 9. Features by system

### 9.1 Consumer system (the most important; mobile-first, fast)

**Flow:** phone camera scans QR → `/s/:qrId` → product landing → "Check freshness" → camera → result → info tabs.

| Feature | Behaviour |
| --- | --- |
| `qr-landing` | Calls `GET /public/q/:qrId` and `GET /health` (warm-up). Shows brand logo, product name, batch, expiry. Loading state with retry (up to 3 attempts, exponential backoff, 45 s total) because the backend host may be waking up. Localised error for unknown QR; recall banner for recalled batches. |
| `freshness-check` | Opens the rear camera with `getUserMedia`, draws a **circular guide**: the indicator must sit in the centre circle and the three reference swatches inside the guide ring. Capture button, lighting tips ("avoid direct sun and coloured light"). Runs the **colour analyser** locally. Button "Choose colour manually" always available. |
| `freshness-result` | Large coloured status screen with icon, text and advice (green: safe; yellow: consume quickly; red: do not consume). Submits the report (`POST /public/q/:qrId/scans`) in the background and retries silently on failure. Shows an expiry warning if expired. |
| `product-info` | Tabs: Product information (ingredients, allergens, nutrition per 100 g, certifications), Storage conditions, Usage tips. |
| `traceability` | Origin (wilaya, description), producer, partner producers, lot number and dates. Highlights the "Algerian local product" angle. |
| `report-photo` | On red only and optional: compress to ≤ 1 MB, upload to ImageKit with the anonymous signature, attach `photoUrl` to the report. Explicit opt-in checkbox. |

**Colour analyser** (client side only, `consumer/features/freshness-check/model/colorAnalyzer.ts`):

1. Capture a frame to a canvas (max 640 px wide).
2. Sample the **indicator region** (centre circle) and the **three reference swatch regions** at positions fixed relative to the guide. Use the **median** colour of each region (robust to glare).
3. Convert RGB → CIELAB.
4. Compute ΔE (CIEDE2000) between the indicator colour and each reference. Because the references are photographed in the **same lighting**, the comparison cancels most lighting effects.
5. Winner = nearest reference. `confidence = 1 − (dMin / (dMin + dSecond))`.
6. If `dMin` is above a maximum or `confidence < 0.6` → return `inconclusive` and prompt a retake or the manual choice.
7. Output `{ status, confidence, source: 'auto' }`. Keep thresholds as constants in one file and unit-test with synthetic colour fixtures (green, yellow, red, warm ambient light, dark photo).

### 9.2 Producer system

| Feature | Behaviour |
| --- | --- |
| `products` | List, create/edit with tabs per language (`ar/fr/en`), ingredients, allergens, nutrition, storage, certifications, origin, image upload (ImageKit direct upload with server signature). |
| `batches` | Create a batch for a product (lot number, dates, quantity, destination wilaya(s)). **After saving, the QR is created automatically** and the QR screen opens. List with status chips and filters (active, watch, critical, recalled, expired). Batch detail: counters, colour distribution chart, timeline, alerts, recall action. |
| `qr-codes` | Render the QR from `qrUrl` with `qrcode`; download PNG/SVG; printable sheet (several copies sized for the pack) with a layout guide for the **reference ring swatches** for the printer. |
| `inventory` | Stock per batch, expiry list sorted by nearest expiry, distributed batches. |
| `alerts` | Realtime list (Firestore listener on `alerts` where `producerId` = own). Alert detail: batch, score, scan breakdown (auto vs manual), photos if any. Actions: acknowledge, resolve with `actionTaken`. A red banner appears app-wide while a critical alert is open. |
| `analytics` | Dashboard from `statsDaily`: most scanned products, colour distribution, **trust rate** (= green ÷ (green+yellow+red) over the period, excluding inconclusive), active zones (from batch destinations), scans over time, filters by period/product. Short insight text for logistics and customer satisfaction. |
| `logistics` | Create shipment for a batch, add steps (place, time, optional temperature/humidity, note), status, out-of-range highlighting. |
| `returns` | Record returns (batch, quantity, reason); adjusts stock; return rate per product. |
| `settings` | Company profile and logo, alert threshold, manual report weight, expiry alert days, notification channels, push-notification permission. |
| `notifications` | Notification centre (realtime), mark as read, enable web push. |
| `support` | Create ticket, follow replies. |

When the subscription is `suspended`, show a blocking banner and make everything read-only except `support` and `settings/profile`.

### 9.3 Admin system

| Feature | Behaviour |
| --- | --- |
| `accounts` | List/search producers, create account (company + email), edit, suspend/reactivate, send password reset, view users and status. |
| `subscriptions` | Per-producer plan and period, record monthly payment, overdue list, revenue by month. |
| `security-audit` | Read-only audit log with filters (actor, action, date); security checklist status. |
| `support` | Ticket inbox, replies, status, and broadcast announcements to producers. |
| `platform-stats` | Platform totals and health: producers, scans, alerts, active subscriptions; maintenance info (app version, last deploy). |

## 10. Security

1. **Roles** only via Firebase custom claims set by the backend. Never trust a role sent by the client.
2. **Firestore Security Rules:** deny all client writes everywhere. Allow reads only for (a) `admin` on everything, (b) `producer` on documents where `resource.data.producerId == request.auth.token.producerId` for `alerts`, `notifications`, `batches` (listeners). `qrCodes`, `scans`, `users`, `payments`, `auditLogs` are not client-readable.
3. Validate **every** body, query and param with zod; strip unknown fields.
4. Helmet, strict CORS (only the Hosting domain and localhost in dev), body size limit 100 KB, HTTPS only.
5. Public endpoints: rate limits (4.4), opaque non-guessable `qrId`, no internal counters in responses, no enumeration (identical 404 for missing/inactive).
6. Secrets only in env variables; never in the repo or the frontend bundle (ImageKit **private** key and Firebase service account stay on the backend).
7. Anonymous ImageKit uploads: signature restricted to folder `/scans`, expires in minutes, file size and type limits enforced via the signature options and re-checked server side when the report is submitted.
8. Every admin action and every producer suspension, reset and recall writes an `auditLogs` entry.
9. Privacy minimalism: store no personal consumer data; scan photos are optional and opt-in.

## 11. Notifications

- **In-app:** document in `notifications`, shown with a realtime listener.
- **Web push (FCM):** the producer enables it in settings; tokens stored on `users/{uid}.fcmTokens`; remove invalid tokens on send failure.
- **Email:** SMTP via nodemailer with templates in `ar`, `fr`, `en`.
- Events: critical freshness alert, expiry soon, subscription due/suspended, support reply, admin announcement.

## 12. Deployment and operations

### 12.1 Backend (SnapDeploy)

Multi-stage `Dockerfile` (build TypeScript, run `node dist/server.js` as non-root). Listen on `process.env.PORT`. Provide `GET /health`. Graceful shutdown on SIGTERM. Env variables (all validated at start-up, fail fast):

`NODE_ENV, PORT, CORS_ORIGINS, FIREBASE_SERVICE_ACCOUNT_BASE64, IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, JOB_SECRET, DEVICE_HASH_SALT, APP_BASE_URL`

### 12.2 Frontend (Firebase Hosting)

`firebase.json` with `public: dist`, SPA rewrite `** → /index.html`, long cache for hashed assets, no cache for `index.html`. Env: `VITE_API_URL, VITE_FIREBASE_*, VITE_VAPID_KEY, VITE_IMAGEKIT_PUBLIC_KEY, VITE_IMAGEKIT_URL_ENDPOINT`.

### 12.3 Free-tier limits to respect

Firestore Spark: about 50 K reads and 20 K writes per day, 1 GiB storage. Therefore: aggregates (`statsDaily`), pagination, no polling, few listeners. Firebase Hosting: about 360 MB/day transfer, so compress images and lazy-load. Verify current ImageKit and SnapDeploy free limits at project start and keep images small (≤ 1 MB, resized with ImageKit URL transforms).

### 12.4 Scheduling

A GitHub Actions workflow (daily cron) calls both job endpoints with `X-Job-Secret`. Jobs must tolerate the container being asleep (retry with a 60 s timeout).

### 12.5 CI

On pull request: lint, type-check, unit tests (backend and frontend). On `main`: build, deploy frontend, deploy backend.

## 13. Quality requirements

- Unit tests for: colour analyser, alert rules and deduplication (services), repositories (Firestore emulator), ViewModels. Integration test for the public scan flow with supertest and the Firestore emulator.
- Accessibility: colour is **never the only signal**; status always has an icon and text.
- Performance: consumer landing JS ≤ 200 KB gzipped; first useful paint on 3G under 4 s.
- Seed script that creates: one admin, one demo producer, two products, three batches with QR codes, sample scans.
- README with local setup (Firebase emulators), env, scripts and an architecture diagram.
- Conventions: feature folders export only through `index.ts`; no cross-feature deep imports; no business logic in controllers or views; naming `*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `use*ViewModel.ts`.

## 14. Implementation phases

| Phase | Deliverable | Done when |
| --- | --- | --- |
| 0 | Monorepo scaffolding, lint/CI, env validation, Firebase emulators, i18n + RTL skeleton, UI kit basics | Both apps run locally; `/health` OK |
| 1 | `auth`, `producers`, `subscriptions`, `audit`; admin accounts + subscriptions features; login + guards | Admin creates a producer who can log in |
| 2 | `products`, `media`, `batches`, `qr`; producer products/batches/qr-codes/inventory | Producer adds a product and a batch and prints a QR |
| 3 | `scans` (public), complete consumer system with colour analyser and manual fallback | A phone scan returns a status and the report is stored |
| 4 | `alerts`, `notifications`, `jobs`; producer alerts + notification centre; web push + email | Three red reports raise a critical alert; expiry alert fires 3 days before |
| 5 | `analytics`; dashboards for producer and admin | Charts read from `statsDaily` |
| 6 | `logistics`, `returns`, `support`; settings | All features in section 9 present |
| 7 | Hardening, security rules, limit checks, PWA, deployment, docs | Production deploy on Hosting + SnapDeploy |

## 15. Acceptance scenarios

1. Admin creates producer "Demo Foods"; the producer receives an email, sets a password and logs in.
2. Producer creates product "Dried tomatoes" (AR/FR/EN) and batch LOT-001 (expiry in 10 days), and sees a QR.
3. A consumer opens the QR URL on a phone, photographs the indicator, gets **green**; the batch `green` counter and today's `statsDaily` increase by one.
4. Three different devices report **red** on LOT-001: the batch becomes `critical`, an alert is created, the producer sees a banner and receives a notification. The same device reporting red twice counts once.
5. A manual red counts as 0.5 (default); with threshold 3, two auto + two manual reds trigger the alert.
6. Producer resolves the alert with `withdrawn`; the batch status updates and the action is logged.
7. Three days before expiry, the daily job creates one `expiry_soon` alert (and no second one on a repeated run).
8. Admin suspends the producer: the producer dashboard becomes read-only, but consumers scanning already printed QR codes still get results.
9. All consumer screens work in Arabic with correct RTL layout, and in French and English.
10. A consumer hitting a cold backend sees a loading state and then the product page without errors.

## 16. Open decisions to confirm with the owner

- Exact free-tier limits and sleep behaviour of SnapDeploy (verify; if the container sleeps, keep the retry logic in 9.1).
- Final alert threshold default (3) and manual report weight (0.5).
- Grace period before suspension (5 days) and scan-photo retention (90 days).
- Whether the printed pack will include the reference swatch ring (required by the colour analyser) and its exact layout, which determines the sampling coordinates.
