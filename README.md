<div align="center">

**العربية** | [English](README.en.md)

# DropZone

**أداة سريعة وخفيفة وآمنة لمشاركة الملفات عبر روابط مؤقتة**

شارك ملفاتك في ثوانٍ عبر روابط تنتهي صلاحيتها تلقائياً، مع إمكانية الحماية بكلمة مرور وتحديد الحد الأقصى لعدد مرات التنزيل — دون الحاجة لتسجيل حساب.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-Components-09090B?style=for-the-badge&logo=shadcnui&logoColor=white)](https://ui.shadcn.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Database_%26_Storage-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Compatible-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

</div>

---

## جدول المحتويات

- [نظرة عامة](#نظرة-عامة)
- [المزايا الرئيسية](#المزايا-الرئيسية)
- [التقنيات المستخدمة](#التقنيات-المستخدمة)
- [هيكل المشروع](#هيكل-المشروع)
- [المتطلبات المسبقة](#المتطلبات-المسبقة)
- [البدء من الصفر (التثبيت والتشغيل)](#البدء-من-الصفر-التثبيت-والتشغيل)
  - [1. استنساخ المشروع وتثبيت الحزم](#1-استنساخ-المشروع-وتثبيت-الحزم)
  - [2. إعداد متغيرات البيئة](#2-إعداد-متغيرات-البيئة)
  - [الخيار الأول: الربط مع Supabase (للإنتاج)](#الخيار-الأول-الربط-مع-supabase-للإنتاج)
  - [الخيار الثاني: التشغيل المحلي عبر PostgreSQL (للاختبار)](#الخيار-الثاني-التشغيل-المحلي-عبر-postgresql-للاختبار)
  - [3. تشغيل التطبيق](#3-تشغيل-التطبيق)
- [طريقة استخدام DropZone](#طريقة-استخدام-dropzone)
- [توثيق واجهة البرمجة (API)](#توثيق-واجهة-البرمجة-api)
- [البنية الأمنية](#البنية-الأمنية)
- [مرجع متغيرات البيئة](#مرجع-متغيرات-البيئة)
- [الترخيص](#الترخيص)

---

## نظرة عامة

**DropZone** هو تطبيق ويب حديث لمشاركة الملفات المؤقتة، مبني بالكامل داخل مشروع **Next.js (App Router)** واحد (واجهة أمامية وخلفية معاً). بدلاً من منصات التخزين السحابي المعقدة أو أنظمة الحسابات، يتيح DropZone لأي مستخدم سحب الملفات وإفلاتها، تحديد مدة الصلاحية وإعدادات الحماية، والحصول فوراً على رابط مشاركة آمن مع رمز إدارة سري.

تم تصميم المشروع بهيكلية مرنة تدعم محركين:
- **للإنتاج والنشر**: قاعدة بيانات **Supabase PostgreSQL** + تخزين **Supabase Storage (Private Bucket)**.
- **للاختبار والتطوير المحلي**: قاعدة بيانات **PostgreSQL** محلية (`pg`) + تخزين محلي خاص على القرص.

---

## المزايا الرئيسية

### رفع الملفات
- **السحب والإفلات (Drag & Drop)**: رفع ملف واحد أو عدة ملفات معاً (حتى 10 ملفات في الدفعة الواحدة، وبحد أقصى 50 ميجابايت للملف افتراضياً).
- **مؤشر تقدم الرفع المباشر**: عرض النسبة المئوية الفعلية للرفع لحظياً عبر `XMLHttpRequest`.
- **معاينة وتحقق فوري**: عرض اسم الملف وحجمه ونوعه قبل الرفع، مع فحص الحجم والعدد ومنع الامتدادات التنفيذية الخطرة على العميل والخادم.

### إعدادات روابط المشاركة
- **صلاحية تلقائية**: اختيار مدة صلاحية الرابط (`ساعة واحدة`، `24 ساعة`، أو `7 أيام`).
- **حماية بكلمة مرور (اختياري)**: تشفير كلمة المرور على الخادم باستخدام `scrypt` قبل السماح بالتنزيل.
- **تحديد عدد مرات التنزيل**: إمكانية وضع حد أقصى لعدد التنزيلات المسموح بها لكل رابط (أو تركه غير محدود).
- **نسخ ومشاركة سريعة**: نسخ الرابط بضغطة واحدة أو مشاركته مباشرة عبر واجهة المشاركة في المتصفح.

### صفحة التنزيل وإدارة الملفات
- **صفحة تنزيل مخصصة (`/f/[shareCode]`)**: تعرض اسم الملف وحجمه ونوعه والوقت المتبقي وعدد التنزيلات، وتطلب كلمة المرور عند تفعيل الحماية، وتظهر رسائل واضحة عند انتهاء الصلاحية أو استنفاد عدد التنزيلات أو حذف الملف.
- **إدارة الملفات (`/manage`)**: متابعة الملفات المرفوعة خلال الجلسة، تحديث حالة التنزيلات مباشرة من قاعدة البيانات، نسخ الروابط، وحذف الملفات وإلغاء روابطها نهائياً باستخدام رمز الإدارة السري `manageToken` — دون الحاجة لتسجيل حساب.

### التصميم وتجربة الاستخدام
- **دعم العربية والإنجليزية**: واجهة كاملة باللغتين العربية (`RTL`) والإنجليزية (`LTR`) مع زر تبديل فوري.
- **الوضع الليلي والنهاري (Dark / Light Mode)**: يدعم تفضيلات النظام تلقائياً مع زر تبديل يدوي وحفظ للاختيار دون وميض.
- **تصميم متجاوب**: يعمل بسلاسة على الهواتف والأجهزة اللوحية وشاشات سطح المكتب.

---

## التقنيات المستخدمة

| الطبقة | التقنية |
| :--- | :--- |
| **إطار العمل** | Next.js 16 (App Router + Route Handlers) |
| **اللغة** | TypeScript 5 |
| **التنسيق والمكونات** | Tailwind CSS 4, shadcn/ui (Radix Primitives), Lucide Icons |
| **قاعدة البيانات** | Supabase PostgreSQL / PostgreSQL المحلي (`pg`) |
| **تخزين الملفات** | Supabase Storage (Private Bucket) / تخزين محلي خاص |
| **الأمان** | Node `crypto` (`scrypt`, `timingSafeEqual`, `randomBytes`), Rate Limiter |

---

## هيكل المشروع

```text
DropZone/
├── supabase/
│   └── schema.sql                  # ملف SQL لإنشاء الجدول والفهارس والدوال وRLS في Supabase/PostgreSQL
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── upload/route.ts                     # POST: التحقق والرفع وإنشاء روابط المشاركة
│   │   │   └── files/
│   │   │       ├── batch/route.ts                  # POST: تحديث حالة ملفات الجلسة في صفحة الإدارة
│   │   │       └── [shareCode]/
│   │   │           ├── route.ts                    # GET: بيانات الملف الآمنة | DELETE: حذف الملف
│   │   │           ├── verify/route.ts             # POST: التحقق من كلمة مرور الرابط
│   │   │           └── download/route.ts           # GET/POST: التحقق الذري وتنزيل الملف عبر الخادم
│   │   ├── f/[shareCode]/page.tsx  # صفحة تنزيل الملف المشارك
│   │   ├── manage/page.tsx         # صفحة إدارة الملفات المرفوعة
│   │   ├── result/page.tsx         # صفحة نتيجة الرفع وعرض الروابط ورموز الإدارة
│   │   ├── globals.css             # إعدادات Tailwind v4 وألوان الوضع الليلي/النهاري
│   │   ├── layout.tsx              # الهيكل الرئيسي وإعداد السمة والاتجاه RTL/LTR
│   │   └── page.tsx                # الصفحة الرئيسية ومنطقة الرفع
│   ├── components/
│   │   ├── providers/app-provider.tsx
│   │   ├── ui/                     # مكونات shadcn/ui (Button, Card, Input, Badge, Progress...)
│   │   ├── navbar.tsx              # شريط التنقل العلوي وتبديل اللغة والسمة
│   │   └── upload-zone.tsx         # مكون السحب والإفلات وإعدادات المشاركة
│   └── lib/
│       ├── db/index.ts             # طبقة قاعدة البيانات (تدعم Supabase وpg)
│       ├── storage/index.ts        # طبقة التخزين (تدعم Supabase Private Bucket والتخزين المحلي)
│       ├── i18n.ts                 # قاموس الترجمة (العربية والإنجليزية)
│       ├── rate-limit.ts           # محدد معدل الطلبات (Rate Limiting)
│       ├── security.ts             # توليد الرموز العشوائية، تشفير scrypt، والتحقق من الملفات
│       ├── session-store.ts        # حفظ بيانات الجلسة في المتصفح
│       ├── types.ts                # تعريفات TypeScript المشتركة
│       └── utils.ts                # دوال مساعدة لتنسيق الأحجام والأوقات
├── .env.example                    # قالب متغيرات البيئة (بدون أي مفاتيح سرية)
├── .gitignore                      # يحمي .env* وnode_modules و.dropzone-storage/ من الرفع
├── LICENSE                         # رخصة MIT
├── README.md                       # التوثيق باللغة العربية
└── README.en.md                    # التوثيق باللغة الإنجليزية
```

---

## المتطلبات المسبقة

- **Node.js** إصدار `20+` و**npm**
- أحد الخيارين التاليين:
  - حساب ومشروع في **Supabase** (للإنتاج والاستضافة السحابية)، **أو**
  - خادم **PostgreSQL** مثبت محلياً (للاختبار المحلي).

---

## البدء من الصفر (التثبيت والتشغيل)

### 1. استنساخ المشروع وتثبيت الحزم

```bash
git clone https://github.com/your-username/DropZone.git
cd DropZone
npm install
```

### 2. إعداد متغيرات البيئة

انسخ ملف القالب إلى `.env.local`:

```bash
cp .env.example .env.local
```

> **ملاحظة أمنية:** ملف `.gitignore` يمنع رفع جميع ملفات `.env*` (عدا `.env.example`) وكذلك مجلد `.dropzone-storage/`، لذلك لن تتسرب مفاتيحك عند الرفع إلى GitHub.

---

### الخيار الأول: الربط مع Supabase (للإنتاج)

1. **أنشئ مشروعاً جديداً** في [supabase.com](https://supabase.com).
2. **إنشاء جدول قاعدة البيانات والدوال وRLS**:
   - افتح لوحة تحكم Supabase ← اذهب إلى **SQL Editor** ← **New Query**.
   - انسخ كامل محتوى ملف [`supabase/schema.sql`](supabase/schema.sql) واضغط **Run**.
   - سيقوم هذا بإنشاء جدول `shared_files`، الفهارس، دالة `claim_file_download` الذرية، وتفعيل **Row Level Security (RLS)** لحماية الجدول من أي وصول مباشر.
3. **إنشاء حاوية تخزين خاصة (Private Bucket)**:
   - اذهب إلى **Storage** ← **New bucket**.
   - اكتب الاسم: `dropzone-files`
   - تأكد من **عدم تحديد** خيار **Public bucket** (يجب أن يكون خاصاً Private).
4. **جلب مفاتيح الاتصال**:
   - اذهب إلى **Project Settings** ← **API**.
   - انسخ **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`) ومفتاح **`service_role`** السري (`SUPABASE_SERVICE_ROLE_KEY`).
   - > **تحذير أمني:** لا تكشف مفتاح `SUPABASE_SERVICE_ROLE_KEY` في الواجهة الأمامية أبداً. المشروع يستخدمه حصرياً داخل الخادم (Route Handlers).
5. **أضف القيم في `.env.local`**:
   ```env
   DB_DRIVER=supabase
   STORAGE_DRIVER=supabase

   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   SUPABASE_STORAGE_BUCKET=dropzone-files

   MAX_FILE_SIZE_MB=50
   MAX_FILES_PER_UPLOAD=10
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

---

### الخيار الثاني: التشغيل المحلي عبر PostgreSQL (للاختبار)

1. **أنشئ قاعدة البيانات ونفّذ ملف الـ SQL**:
   ```bash
   createdb dropzone
   psql -d dropzone -f supabase/schema.sql
   ```
2. **عدّل ملف `.env.local`**:
   ```env
   DB_DRIVER=postgres
   STORAGE_DRIVER=local

   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/dropzone
   LOCAL_STORAGE_DIR=./.dropzone-storage

   MAX_FILE_SIZE_MB=50
   MAX_FILES_PER_UPLOAD=10
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
   *(عدّل اسم المستخدم وكلمة المرور والمنفذ في `DATABASE_URL` حسب إعدادات PostgreSQL لديك).*

---

### 3. تشغيل التطبيق

**وضع التطوير (Development):**
```bash
npm run dev
```

**وضع الإنتاج (Production):**
```bash
npm run build
npm start
```

افتح المتصفح على الرابط: [http://localhost:3000](http://localhost:3000)

---

## طريقة استخدام DropZone

1. **رفع الملفات (`/`)**:
   - اسحب ملفاً أو عدة ملفات وأفلتها في منطقة الرفع.
   - اختر مدة صلاحية الرابط (`ساعة واحدة`، `24 ساعة`، أو `7 أيام`).
   - أضف كلمة مرور أو حداً أقصى للتنزيلات (اختياري).
   - اضغط **رفع وإنشاء روابط المشاركة**.
2. **مشاركة الروابط (`/result`)**:
   - انسخ رابط المشاركة (`/f/<shareCode>`) أو شاركه مباشرة.
   - احتفظ برمز الإدارة السري إذا أردت حذف الملف لاحقاً من جهاز أو متصفح آخر.
3. **تنزيل الملف (`/f/[shareCode]`)**:
   - يعرض تفاصيل الملف والوقت المتبقي وعدد التنزيلات.
   - يطلب كلمة المرور إن وُجدت، ثم يسمح بالتنزيل الآمن.
4. **إدارة الملفات (`/manage`)**:
   - يعرض الملفات المرفوعة في الجلسة الحالية مع عدد التنزيلات والوقت المتبقي وإمكانية الحذف الفوري، أو الحذف اليدوي عبر إدخال `shareCode` و`manageToken`.

---

## توثيق واجهة البرمجة (API)

| الطريقة | المسار | الوصف |
| :--- | :--- | :--- |
| `POST` | `/api/upload` | رفع ملف أو عدة ملفات (`multipart/form-data`) وإنشاء روابط المشاركة. |
| `GET` | `/api/files/[shareCode]` | جلب البيانات الوصفية الآمنة للملف دون كشف كلمة المرور المشفرة أو مسار التخزين. |
| `DELETE` | `/api/files/[shareCode]` | حذف الملف من التخزين وقاعدة البيانات (يتطلب `x-manage-token`). |
| `POST` | `/api/files/[shareCode]/verify` | التحقق من كلمة مرور الرابط المحمي. |
| `GET` / `POST` | `/api/files/[shareCode]/download` | التحقق من الصلاحية وكلمة المرور والحد الأقصى، زيادة العداد ذرياً، وتنزيل الملف. |
| `POST` | `/api/files/batch` | تحديث حالة ملفات الجلسة في صفحة الإدارة بعد التحقق من رموز الإدارة. |

---

## البنية الأمنية

- **تخزين خاص بالكامل (Private Storage)**: لا يتم تقديم أي ملف عبر روابط عامة مباشرة؛ جميع التنزيلات تمر عبر الخادم `/api/files/[shareCode]/download`.
- **التحقق على الخادم**: فحص حجم الملف، عدد الملفات، ومنع الامتدادات التنفيذية الخطرة (`.exe`, `.bat`, `.sh`, `.msi`, `.dll`, `.ps1`, إلخ).
- **رموز عشوائية غير قابلة للتخمين**: توليد `shareCode` و`manageToken` باستخدام `crypto.randomBytes`.
- **تشفير الأسرار**: تشفير كلمات المرور ورموز الإدارة باستخدام `crypto.scryptSync` مع Salt عشوائي فريد والتحقق عبر `crypto.timingSafeEqual`.
- **منع تجاوز حد التنزيلات**: تنفيذ التحقق وزيادة `download_count` في استعلام ذري واحد (`claim_file_download`).
- **تحديد معدل الطلبات (Rate Limiting)**: حماية مسارات الرفع والتحقق والتنزيل والحذف برمز `429 Too Many Requests`.
- **حماية المسارات**: التحقق من عدم خروج مسارات التخزين المحلي عن مجلد `LOCAL_STORAGE_DIR`.

---

## مرجع متغيرات البيئة

| المتغير | مطلوب؟ | الافتراضي | الوصف |
| :--- | :--- | :--- | :--- |
| `DB_DRIVER` | لا | تلقائي | `"supabase"` أو `"postgres"` |
| `STORAGE_DRIVER` | لا | تلقائي | `"supabase"` أو `"local"` |
| `NEXT_PUBLIC_SUPABASE_URL` | مع Supabase | — | رابط مشروع Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | مع Supabase | — | مفتاح Service Role السري (للاستخدام الخادمي فقط) |
| `SUPABASE_STORAGE_BUCKET` | لا | `dropzone-files` | اسم حاوية التخزين الخاصة في Supabase |
| `DATABASE_URL` | مع PostgreSQL | — | رابط الاتصال بقاعدة بيانات PostgreSQL |
| `LOCAL_STORAGE_DIR` | لا | `./.dropzone-storage` | مجلد التخزين المحلي الخاص |
| `MAX_FILE_SIZE_MB` | لا | `50` | الحد الأقصى لحجم الملف بالميجابايت |
| `MAX_FILES_PER_UPLOAD` | لا | `10` | الحد الأقصى لعدد الملفات في الرفعة الواحدة |
| `NEXT_PUBLIC_APP_URL` | لا | عنوان الطلب | الرابط الأساسي المستخدم عند توليد روابط المشاركة |

---

## الترخيص

هذا المشروع مرخص تحت **رخصة MIT** — راجع ملف [LICENSE](LICENSE) لمزيد من التفاصيل.
