# منصة فيديوهات الموظفين — Xceed × مصر الرقمية (PWA + Supabase)

تطبيق ويب للموبايل قابل للتثبيت (**Progressive Web App**) بشعاري **Xceed** و**مصر الرقمية**، جاهز للنشر الدائم 24/7 عبر **GitHub** + **Cloudflare Pages / Netlify / GitHub Pages** + **Supabase**.

## خطوات التشغيل الدائم (في 5 دقائق)

### 1. إنشاء قاعدة البيانات على Supabase (مجاني)
1. أنشئ مشروع جديد على [supabase.com](https://supabase.com).
2. افتح **SQL Editor** ← **New Query**.
3. الصق محتوى ملف [`supabase/schema.sql`](supabase/schema.sql) بالكامل واضغط **Run**.
4. افتح **Settings → API** وانسخ:
   - **Project URL**
   - **anon public key**
5. الصقهم داخل ملف [`config.js`](config.js):
```js
window.APP_CONFIG = {
  SUPABASE_URL: 'https://YOUR-PROJECT.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR-ANON-KEY'
};
```
> **بيانات المسؤول الرئيسي الافتراضية في Supabase:** `admin` / `123456` — غيّرها فوراً بعد أول دخول من صفحة **حسابي**.

### 2. النشر الدائم التلقائي من GitHub
المشروع جاهز لـ:
- **GitHub Pages** تلقائياً عن طريق `.github/workflows/deploy-pages.yml` (من إعدادات المستودع: `Settings → Pages → Source: GitHub Actions`).
- أو **Cloudflare Pages** (اربط مستودع GitHub واختر بدون Build Command ومجلد النشر `/`).
- أو **Netlify** (اربط مستودع GitHub — ملف `netlify.toml` جاهز تلقائياً).

### 3. نصيحة مهمة للفيديوهات
لضمان إن الفيديوهات تشتغل 24/7 بدون ما تقع أو تقطع مع ضغط الموظفين:
- ارفع الفيديوهات **غير مدرجة (Unlisted)** على **YouTube** (مجاني ومش بيقع أبداً) والصق الرابط في شاشة **رفع فيديو**، أو استخدم **Bunny Stream / Cloudflare Stream** لو عايزها مقفولة تماماً للموظفين فقط.
- زرار رفع ملف الإكسيل (`.xlsx` / `.csv`) شغال 100% على المتصفح الحقيقي (Chrome / Safari)، وكمان في مربع **لصق مباشر من Excel**.

## الأمان
- كل كلمات مرور المسؤولين متشفّرة بـ **bcrypt (`pgcrypto`)** داخل قاعدة البيانات.
- كل الجداول مقفولة بـ **RLS**، ومفيش أي وصول مباشر بدون جلسة مصدّقة (`app_sessions`) عبر دوال RPC محمية.
