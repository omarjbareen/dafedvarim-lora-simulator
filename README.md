# דפי בדרכים

פרויקט סיום בקורס פיתוח אתרים, הממחיש מערכת סימולציה חינוכית לחיפוש והתראה על מכשירי דפיברילטור ניידים באמצעות טכנולוגיות LoRa/Mesh. הפרויקט נועד להציג עקרונות של ארכיטקטורת מיקרו-שירותים, ממשק משתמש רספונסיבי, שירותי אימות, ושילוב עם מסד נתונים.

## מה כולל הפרויקט
- ממשק React + TypeScript עם RTL והדמיה של מסלול סימולציה
- שירות Express עבור לוגיקת עסקית, הרשמות, אירועי חירום ו-Marketing
- שירות אימות Express + MongoDB עבור כניסת מנהל
- Docker Compose עבור PostgreSQL ו-MongoDB
- תיעוד בסיסי והסבר לקראת הגנה בעל-פה

## מבנה התיקיות
- client/ - צד לקוח (Vite + React + Tailwind)
- core-api/ - שירות לוגיקה עסקית ו-API ראשי
- auth-api/ - שירות אימות וגישה למנהלים
- docs/ - מסמכי ארכיטקטורה ותיעוד
- docker-compose.yml - שרתי מסדי הנתונים

## הרצה מקומית מלאה עם מסדי נתונים
המערכת משתמשת ב-PostgreSQL עבור `core-api` וב-MongoDB עבור `auth-api`.
ברירת המחדל היא עבודה מול מסדי הנתונים האמיתיים. מצב זיכרון זמני מופעל רק אם מגדירים `ALLOW_MEMORY_FALLBACK=true`.

### דרישות
- Node.js ו-npm
- Docker Desktop פעיל
- פורטים פנויים:
  - client: http://localhost:5174
  - core-api: http://localhost:4001
  - auth-api: http://localhost:4002
  - PostgreSQL: localhost:5432
  - MongoDB: localhost:27017

### התקנה ראשונה
```bash
npm run install:all
npm run db:up
npm run db:generate
npm run db:push
npm run seed
npm run dev
```

אפשר גם להריץ את שלבי מסד הנתונים יחד:
```bash
npm run db:setup
npm run dev
```

### פקודות Docker
```bash
docker compose up -d postgres mongo
docker compose ps
docker compose down
```

### Prisma ו-PostgreSQL
```bash
npm exec --prefix core-api -- prisma generate
npm exec --prefix core-api -- prisma db push
npm run seed --prefix core-api
```
פקודת ה-seed מאפסת את נתוני הסימולציה ויוצרת בדיוק 50 מכשירים דמיוניים ותוכן שיווקי.

### MongoDB ומשתמש מנהל
`auth-api` יוצר בזמן העלייה משתמש מנהל אם אינו קיים:
- username: `micha`
- password: `1234`

הסיסמה נשמרת כ-hash בעזרת bcrypt, ו-refresh tokens נשמרים באוסף `refreshtokens` ב-MongoDB.

### בדיקות מהירות
```bash
curl http://localhost:4001/health
curl http://localhost:4002/health
```

## הערה חשובה
הפרויקט הוא סימולציה חינוכית בלבד ואינו מחובר לרשתות חירום אמיתיות.
