# دليل إعداد ونشر EcoSmart Packaging في بيئة الإنتاج (Production)

## 1. تجهيز Firebase (المشروع: `ecosmart-b5599`)

1. في Firebase Console فعّلي:
   - **Authentication → Sign-in method → Email/Password**
   - **Cloud Firestore** (وضع Production)
2. انشري قواعد Firestore وفهارسها المركبة من جذر المشروع:
   ```bash
   firebase login
   firebase use ecosmart-b5599
   firebase deploy --only firestore
   ```
3. أنشئي مفتاح حساب الخدمة (**Project Settings → Service accounts → Generate new private key**)، وحوّليه إلى Base64 لوضعه في مزود استضافة الخلفية:
   ```bash
   base64 -w 0 serviceAccountKey.json
   ```

---

## 2. نشر الخلفية (`backend/`) عبر Docker (SnapDeploy / Render / Railway / Cloud Run)

1. انسخي [backend/.env.production.example](backend/.env.production.example) واضبطي القيم في صفحة **Environment Variables** لدى مزود الاستضافة:
   - `NODE_ENV=production`
   - `PORT=4000`
   - `APP_BASE_URL=https://ecosmart-b5599.web.app` (أو نطاقك المخصص)
   - `CORS_ORIGINS=https://ecosmart-b5599.web.app,https://ecosmart-b5599.firebaseapp.com`
   - `DEVICE_HASH_SALT` و`JOB_SECRET`: ولّديهما بـ `openssl rand -hex 32`
   - `FIREBASE_SERVICE_ACCOUNT_BASE64`: ناتج `base64` من الخطوة 1
   - `IMAGEKIT_*` و`SMTP_*` (اختياريان عند البدء، مطلوبان لرفع الصور وإرسال البريد الفعلي)
2. اختاري `backend/Dockerfile` كملف البناء (مبني بنمط Multi-stage + مستخدم non-root + `HEALTHCHECK` مدمج + `trust proxy` مفعّل).
3. بعد النشر تحققي من صحة الخادم:
   ```bash
   curl https://api.your-domain.com/api/v1/health
   # المتوقع: {"ok":true,"service":"ecosmart-api","version":"1.0.0"}
   ```
4. لإنشاء حساب الإدارة الأول وبيانات البداية (مرة واحدة فقط):
   ```bash
   cd backend && npm run seed
   ```
   *(غيّري كلمة مرور `admin@ecosmart.dz` فورًا بعد أول دخول).*

---

## 3. نشر الواجهة الأمامية (`frontend/`) على Firebase Hosting

1. انسخي [frontend/.env.production.example](frontend/.env.production.example) إلى `frontend/.env.production` وضعي رابط الخلفية المنشور في `VITE_API_URL` (ينتهي بـ `/api/v1`).
2. ابني الواجهة وانشريها:
   ```bash
   cd frontend
   npm ci
   npm run build
   cd ..
   firebase deploy --only hosting
   ```

---

## 4. بديل النشر الذاتي الكامل (VPS عبر Docker Compose)

إذا أردتِ تشغيل الخلفية والواجهة معًا على خادم VPS:
```bash
cp backend/.env.production.example backend/.env.production
# عدّلي القيم داخل backend/.env.production ثم شغّلي:
docker compose -f docker-compose.prod.yml up -d --build
```

---

## 5. تفعيل المهام اليومية المجدولة (GitHub Actions)

في إعدادات مستودع GitHub (**Settings → Secrets and variables → Actions**)، أضيفي:
- `API_BASE_URL` = رابط الخلفية بدون `/api/v1` (مثل `https://api.your-domain.com`)
- `JOB_SECRET` = نفس قيمة `JOB_SECRET` في الخلفية

سيقوم ملف [.github/workflows/daily-jobs.yml](.github/workflows/daily-jobs.yml) تلقائيًا كل يوم بتشغيل `expiry-check` و`subscription-check`.
