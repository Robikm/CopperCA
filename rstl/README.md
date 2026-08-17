# RSTL Africa — Copperbelt Intelligence (rstl-africa.com)

Next.js 14 + Supabase. Gated dashboard: visitors request access → lead sits **pending** →
you (admin) approve → they can sign in and see the producer dashboard.
Access is enforced in the database (row-level security), not only in the UI.

## מדריך פריסה (עברית) — ~30 דקות

### 1. Supabase (מסד נתונים + משתמשים)
1. https://supabase.com → New project (שם: rstl-intel, region: Frankfurt/EU). שמור את סיסמת ה-DB.
2. **SQL Editor** → הדבק את `supabase/schema.sql` → Run.
   - **לפני ההרצה** החלף בקובץ את `CHANGE_ME@rstl-africa.com` באימייל שלך. זה מגדיר אותך כ-admin יחיד.
   - להוספת admin נוסף בעתיד: `insert into public.admin_emails(email) values ('x@y.com');`
3. SQL Editor → הדבק את `supabase/seed.sql` → Run (טוען את 59 היצרנים).
4. **Authentication → URL Configuration**:
   - Site URL: `https://rstl-africa.com`
   - Redirect URLs: `https://rstl-africa.com/auth/callback`, `http://localhost:3000/auth/callback`
5. **Authentication → Providers → Email**: השאר "Confirm email" דלוק (מומלץ).
   Supabase שולח מיילים מדומיין שלהם עם מגבלת ~3 בשעה — מספיק להתחלה.
   לייצור אמיתי: Authentication → SMTP Settings → חבר Resend / Postmark / Google Workspace.
6. **Project Settings → API**: העתק `Project URL`, `anon public key`, `service_role key`.

### 2. GitHub
1. צור ריפו פרטי `rstl-intel`, העלה את כל הקבצים כאן (בלי `.env`).

### 3. Vercel (אחסון)
1. https://vercel.com → Add New → Project → Import מהריפו.
2. Environment Variables (Production + Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`  ← סודי, משמש רק בשרת לפעולות admin
   - `NEXT_PUBLIC_SITE_URL` = `https://rstl-africa.com`
3. Deploy. תקבל כתובת `*.vercel.app` — בדוק שהכול עובד שם קודם.

### 4. חיבור הדומיין rstl-africa.com
1. Vercel → Project → Settings → Domains → Add `rstl-africa.com` וגם `www.rstl-africa.com`.
2. אצל רשם הדומיין (GoDaddy / Namecheap / Cloudflare) הוסף:
   - `A`     `@`    → `76.76.21.21`
   - `CNAME` `www`  → `cname.vercel-dns.com`
   (אם ה-DNS ב-Cloudflare — כבה את הענן הכתום/proxy לרשומות האלה.)
3. המתן 5–60 דק' ל-DNS + SSL אוטומטי.
   > אם יש כבר אתר תדמית על הדומיין ורוצים לשמור אותו: שים את הפרויקט על `intel.rstl-africa.com`
   > (CNAME `intel` → `cname.vercel-dns.com`) ועדכן את ה-URLs ב-Supabase וב-Vercel בהתאם.

### 5. בדיקה
1. היכנס ל-`/register` עם אימייל אחר → אשר מייל → תראה "Pending verification".
2. היכנס עם האימייל שלך (צור לעצמך חשבון ב-/register — כי האימייל שלך ב-admin_emails, אתה נכנס ישר).
3. `/admin` → אשר את הליד → אותו משתמש נכנס ורואה `/dashboard`.

## תפעול יומיומי
- **לידים**: `/admin` — סינון pending/approved/rejected, אישור/דחייה/מחיקה, הערה פנימית.
- **עדכון נתוני יצרנים**: Supabase → Table editor → `producers` (עריכה ישירה, מתעדכן מיד באתר).
- **התראה במייל על ליד חדש** (אופציונלי): Supabase → Database → Webhooks → on INSERT `profiles`
  → HTTP request ל-Zapier / Make / Resend. אפשר גם להוסיף אחר כך.

## מבנה
- `app/` דפים: landing, login, register, pending, dashboard, admin, auth routes
- `components/Dashboard.jsx` הדשבורד (רצועת ציר, מפה, טבלה, CSV)
- `lib/supabase/` לקוחות Supabase (דפדפן / שרת / service-role)
- `middleware.js` רענון session + הגנה על נתיבים
- `supabase/schema.sql` טבלאות, טריגר יצירת פרופיל, RLS ; `supabase/seed.sql` הנתונים

## פיתוח מקומי
```
npm install
cp .env.example .env.local   # ומלא ערכים
npm run dev                  # http://localhost:3000
```
