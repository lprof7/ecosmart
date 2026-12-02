# دليل إعداد ونشر EcoSmart Packaging في بيئة الإنتاج (Production)

> **لا حاجة لملف `serviceAccountKey.json`:** تتصل الخلفية بـ Firebase عبر `FIREBASE_API_KEY` و`FIREBASE_PROJECT_ID` فقط.

## 1. نشر قواعد وفهارس Firestore (المشروع: `ecosmart-b5599`)

```bash
firebase login
firebase use ecosmart-b5599
firebase deploy --only firestore
```

---

## 2. نشر الخلفية (`backend/`) على Render عبر Docker

1. أنشئ **New Web Service** على [Render](https://dashboard.render.com) واربطه بمستودع GitHub.
2. اضبط الإعدادات:
   - **Root Directory:** `backend`
   - **Runtime:** `Docker`
   - **Health Check Path:** `/api/v1/health`
3. أضف متغيرات البيئة التالية من [backend/.env.production.example](backend/.env.production.example):
   - `NODE_ENV=production`
   - `PORT=4000`
   - `APP_BASE_URL=https://ecosmart-b5599.web.app`
   - `CORS_ORIGINS=https://ecosmart-b5599.web.app,https://ecosmart-b5599.firebaseapp.com`
   - `DEVICE_HASH_SALT` و`JOB_SECRET` *(ولّدهما عبر `openssl rand -hex 32`)*
   - `USE_FIREBASE_EMULATOR=false`
   - `FIREBASE_API_KEY=AIzaSyBoRtoxpSSBzFe_-DPneAvQd7tnKPeeo6w`
   - `FIREBASE_AUTH_DOMAIN=ecosmart-b5599.firebaseapp.com`
   - `FIREBASE_PROJECT_ID=ecosmart-b5599`
   - `FIREBASE_STORAGE_BUCKET=ecosmart-b5599.firebasestorage.app`
   - `FIREBASE_MESSAGING_SENDER_ID=731474522267`
   - `FIREBASE_APP_ID=1:731474522267:web:b83fb2861a6777f255563e`
4. تحقق من نجاح النشر عبر:
   ```bash
   curl https://YOUR-RENDER-URL.onrender.com/api/v1/health
   ```

---

## 3. نشر الواجهة الأمامية (`frontend/`) على Firebase Hosting

1. انسخ [frontend/.env.production.example](frontend/.env.production.example) إلى `frontend/.env.production` وضع رابط Render في `VITE_API_URL` (ينتهي بـ `/api/v1`).
2. ابني الواجهة وانشرها:
   ```bash
   cd frontend && npm ci && npm run build && cd ..
   firebase deploy --only hosting
   ```
3. افتح موقعك على `https://ecosmart-b5599.web.app`.
