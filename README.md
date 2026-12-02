# EcoSmart Packaging

منصة SaaS متكاملة لتتبع وفحص نضارة المنتجات الغذائية الجزائرية عبر التغليف الحيوي الذكي ورموز QR، مبنية بفصل تام بين الخلفية (`backend/`) والواجهة الأمامية (`frontend/`).

## المعمارية

- **`backend/`**: خادم API مستقل (**Node.js 20 + Express + TypeScript + Zod + Firebase Admin**) يعمل على المنفذ `4000` ويكشف نقاط `/api/v1/*` لجميع الخدمات الـ 16:
  `auth`, `producers`, `subscriptions`, `audit`, `products`, `batches`, `qr`, `media`, `scans`, `alerts`, `notifications`, `jobs`, `analytics`, `logistics`, `returns`, `support`.
- **`frontend/`**: تطبيق SPA/PWA مستقل (**React 18 + Vite + TypeScript + Tailwind CSS + TanStack Query + Zustand + Recharts + i18next**) يعمل على المنفذ `5173` ومقسّم إلى 3 أنظمة معزولة (`consumer`، `producer`، `admin`) مع دعم العربية (RTL) والفرنسية والإنجليزية ومحلل الألوان (`RGB → CIELAB → CIEDE2000`).

## التشغيل المحلي (مع Firebase Emulators)

### 1. تشغيل محاكيات Firebase (Auth + Firestore)
من جذر المشروع:
```bash
firebase emulators:start --only auth,firestore
```

### 2. تهيئة البيانات الأولية وتشغيل الخلفية (`backend/`)
في طرفية جديدة:
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```
سيعمل الـ API على `http://localhost:4000/api/v1` (وفحص الصحة على `http://localhost:4000/api/v1/health`).

### 3. تشغيل الواجهة الأمامية (`frontend/`)
في طرفية ثالثة:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
افتح المتصفح على `http://localhost:5173`.

## حسابات التجربة (بعد تشغيل `npm run seed`)
- **الإدارة (Admin):** `admin@ecosmart.dz` / `Admin1234!`
- **المنتِج (Producer):** `producer@elwaha.dz` / `Producer1234!`
- **رابط QR تجريبي للمستهلك:** `http://localhost:5173/s/ecoLOT001ABC`

## الاختبارات والتحقق

```bash
# الخلفية
cd backend && npm run typecheck && npm run build && npm test

# الواجهة الأمامية
cd frontend && npm run typecheck && npm run build && npm test
```
