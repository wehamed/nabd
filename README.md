# FitPro - منصة التدريب الرياضي المتكاملة

منصة متكاملة للتدريب الرياضي عبر الإنترنت مع دعم كامل للغة العربية (RTL).

## التقنيات المستخدمة

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: JWT (Access + Refresh Token)
- **Payments**: Stripe (Subscriptions + Webhooks)
- **Video Storage**: روابط فيديو محمية (Vimeo Private embed / Cloudflare Stream)
- **File Storage**: روابط PDF (S3 / Cloudinary / محلي)

## هيكل المشروع

```
├── frontend/                 # Next.js App (فرونت إند)
│   ├── app/                  # صفحات التطبيق (App Router)
│   │   ├── page.tsx          # الصفحة الرئيسية (Landing)
│   │   ├── pricing/          # صفحة الباقات
│   │   ├── login/            # تسجيل الدخول
│   │   ├── register/         # إنشاء حساب
│   │   └── dashboard/
│   │       ├── coach/        # لوحة تحكم المدرب
│   │       └── client/       # لوحة تحكم العميل
│   ├── components/           # مكونات مشتركة
│   └── lib/                  # مكتبات و APIs
├── src/                      # Backend (باك إند)
│   ├── modules/              # وحدات التطبيق
│   │   ├── auth/             # المصادقة (JWT)
│   │   ├── programs/         # البرامج التدريبية
│   │   ├── subscriptions/    # الاشتراكات (Stripe)
│   │   ├── webhooks/         # Webhooks (Stripe)
│   │   ├── plans/            # خطط الأسعار
│   │   └── billing/          # الفواتير
│   ├── middleware/            # Middleware
│   ├── shared/               # مشترك (Prisma, Logger, Errors)
│   ├── config/               # إعدادات البيئة
│   └── jobs/                 # BullMQ job queues
├── prisma/                   # Prisma schema
│   └── schema.prisma
├── .env.example
└── README.md
```

## كيفية تشغيل المشروع محلياً

### 1. المتطلبات الأساسية

- Node.js 18+
- PostgreSQL (محلي أو Docker)
- Stripe account (test mode)

### 2. إعداد قاعدة البيانات

```bash
# إنشاء قاعدة بيانات PostgreSQL
createdb fitness_platform

# أو باستخدام Docker:
docker run -d --name fitness-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=fitness_platform -p 5432:5432 postgres:16
```

### 3. إعداد المتغيرات البيئية

```bash
cp .env.example .env
# عدّل القيم في .env حسب إعداداتك
```

### 4. تشغيل الباك إند (Backend)

```bash
# تثبيت الاعتماديات
npm install

# إنشاء جداول قاعدة البيانات
npx prisma migrate dev --name init

# تشغيل خادم التطوير
npm run dev
```

### 5. تشغيل الفرونت إند (Frontend)

```bash
cd frontend
npm install
npm run dev
```

### 6. فتح التطبيق

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Health check: http://localhost:3001/health

## إعداد Stripe (Test Mode)

### 1. إنشاء حساب Stripe Test

1. سجل في [Stripe Dashboard](https://dashboard.stripe.com/)
2. فعّل وضع الاختبار (Test mode)
3. احصل على المفاتيح من Developers → API keys

### 2. إنشاء منتج وسعر

```bash
# استخدم Stripe CLI لإنشاء منتج وسعر
stripe products create --name "الاشتراك الشهري" --description "وصول كامل لجميع البرامج"
stripe prices create --product=<product_id> --unit-amount=2999 --currency=usd --recurring[interval]=month
```

أو أنشئ المنتج يدوياً من لوحة تحكم Stripe.

### 3. ربط Webhook محلياً

```bash
# ثبّت Stripe CLI: https://stripe.com/docs/stripe-cli
stripe listen --forward-to localhost:3001/api/v1/webhooks/stripe

# انسخ webhook signing secret (whsec_...) وأضفه إلى .env
```

### 4. أضف Stripe Price ID إلى .env

```
STRIPE_PRICE_ID=price_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

## أنواع الحسابات

- **مدرب (COACH)**: يمكنه إنشاء وإدارة البرامج التدريبية، إضافة فيديوهات وخطط غذائية، ومشاهدة قائمة العملاء.
- **متدرب (CLIENT)**: يمكنه الاشتراك في الباقة، مشاهدة الفيديوهات، وتحميل الخطط الغذائية (عند توفر اشتراك نشط).

## الـ APIs المتاحة

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | تسجيل مستخدم جديد |
| POST | `/api/v1/auth/login` | تسجيل الدخول |
| POST | `/api/v1/auth/refresh` | تجديد التوكن |
| GET | `/api/v1/auth/me` | بيانات المستخدم الحالي |
| GET | `/api/v1/auth/verify-email` | تأكيد البريد الإلكتروني |
| POST | `/api/v1/auth/forgot-password` | نسيت كلمة المرور |
| POST | `/api/v1/auth/reset-password` | إعادة تعيين كلمة المرور |
| GET | `/api/v1/plans` | قائمة خطط الأسعار |
| POST | `/api/v1/subscriptions/create-checkout-session` | إنشاء جلسة دفع |
| GET | `/api/v1/subscriptions/my` | حالة اشتراكي |
| GET | `/api/v1/subscriptions/portal` | بوابة إدارة الاشتراك |
| POST | `/api/v1/webhooks/stripe` | Webhook من Stripe |
| GET | `/api/v1/programs` | قائمة البرامج (للمدرب) |
| POST | `/api/v1/programs` | إنشاء برنامج جديد |
| GET | `/api/v1/programs/:id` | تفاصيل البرنامج |
| POST | `/api/v1/programs/:id/videos` | إضافة فيديو |
| POST | `/api/v1/programs/:id/nutrition` | إضافة خطة غذائية |
| GET | `/api/v1/programs/coach/clients` | قائمة العملاء (للمدرب) |
| GET | `/api/v1/client/programs` | البرامج المتاحة (للعميل) |
| GET | `/api/v1/client/programs/:id` | تفاصيل البرنامج (للعميل) |

## خطوات النشر المقترحة

### Frontend (Vercel)

1. ارفع الكود إلى GitHub
2. اتصل بـ Vercel واختر مستودع `frontend/`
3. أضف المتغيرات البيئية في Vercel Dashboard
4. ينشر تلقائياً مع كل commit

### Backend (Render / Railway)

1. ادفع الكود إلى GitHub
2. أنشئ خدمة جديدة على Render من المستودع
3. استخدم `npm run build && npm start` كأمر التشغيل
4. أضف متغيرات البيئة (DATABASE_URL, JWT_SECRET, STRIPE_...)

### Database (Neon / Supabase / Render PostgreSQL)

- استخدم قاعدة PostgreSQL مُدارة مثل Neon, Supabase, أو Render PostgreSQL
- حدّث `DATABASE_URL` في متغيرات البيئة
- شغّل `npx prisma migrate deploy` لإنشاء الجداول

## التطوير والتوسع المستقبلي

- إضافة نظام مراجعات وتقييمات
- دردشة مباشرة بين المدرب والعميل
- إحصائيات متقدمة وتقارير
- تطبيق موبايل (React Native)
- WebSockets للإشعارات الفورية
- اختبارات شاملة (Unit + Integration + E2E)
