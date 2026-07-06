# סיור קוד בעברית

## מבנה כללי
הפרויקט מחולק לשלושה חלקים:
- `client/` - ממשק React + TypeScript, RTL, ניווט, טפסים, מפה ולוח ניהול.
- `core-api/` - Express + Prisma + PostgreSQL עבור מכשירים, הרשמות, אירועי חירום ותוכן שיווקי.
- `auth-api/` - Express + Mongoose + MongoDB עבור כניסת מנהל, JWT ו-refresh tokens.

## client
- `client/src/App.tsx` מגדיר את הנתיבים הראשיים ואת `ProtectedRoute`.
- `client/src/pages/HomePage.tsx` מציג את דף הבית, הסבר LoRa, זרימת סימולציה וקישור למפת MDA.
- `client/src/pages/EmergencyPage.tsx` מפעיל סימולציית חירום ושומר תוצאות מה-API.
- `client/src/components/MapView.tsx` מציג מפה, נקודת אירוע, מכשירים ומסלול דמה.
- `client/src/pages/RegisterPage.tsx` מכיל טופס הרשמה עם ולידציה בצד לקוח, כולל סוג/דגם רכיב LoRa.
- `client/src/pages/LoraPage.tsx` מסביר LoRa/Mesh וכולל כרטיסי חיפוש ציוד ואזהרת 433MHz.
- `client/src/pages/AdminDashboardPage.tsx` מציג ומנהל מכשירים, הרשמות ותוכן שיווקי.
- `client/src/context/AuthContext.tsx` מנהל login, logout, refresh token וטעינת פרופיל מנהל.
- `client/src/hooks/useApi.ts` מספק פונקציית request יציבה ל-core-api.

## core-api
- `core-api/src/index.ts` מכיל את כל נתיבי ה-API הראשיים:
  - `/health`
  - `/api/devices`
  - `/api/registrations`
  - `/api/emergencies`
  - `/api/marketing`
  - `/api/admin/*`
- `core-api/prisma/schema.prisma` מגדיר את מודלי PostgreSQL: `Device`, `Registration`, `EmergencyEvent`, `MarketingContent`.
- `core-api/src/seed.ts` מאפס נתוני סימולציה ויוצר בדיוק 50 מכשירים דמיוניים ותוכן שיווקי.

## auth-api
- `auth-api/src/index.ts` מגדיר את מודלי Mongoose `User` ו-`RefreshToken`.
- בעת עליית השירות נוצר משתמש מנהל `micha` אם אינו קיים.
- סיסמת המנהל נשמרת עם bcrypt.
- `/api/auth/login` מנפיק access token ו-refresh token.
- `/api/auth/refresh` מבצע rotation ל-refresh token ושומר את הסשן החדש ב-MongoDB.

## מסדי נתונים
- PostgreSQL רץ דרך Docker Compose על `127.0.0.1:5432`.
- MongoDB רץ דרך Docker Compose על `127.0.0.1:27017`.
- ברירת המחדל היא שימוש במסדי נתונים אמיתיים. fallback לזיכרון אפשרי רק אם `ALLOW_MEMORY_FALLBACK=true`.

