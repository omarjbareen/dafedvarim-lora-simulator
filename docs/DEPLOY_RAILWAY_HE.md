# פריסה ל-Railway

מסמך זה מתאר הכנה ופריסה של Dafedvarim ל-Railway. אין לשמור סודות בקוד או ב-GitHub; כל סיסמה, JWT secret וכתובת שירות אמיתית מוגדרים דרך Railway Variables בלבד.

## מבנה השירותים ב-Railway

1. `Postgres` - שירות PostgreSQL מנוהל של Railway.
2. `Mongo` - שירות MongoDB מנוהל של Railway.
3. `core-api` - Express + Prisma, נפרס מתוך root directory: `/core-api`.
4. `auth-api` - Express + Mongoose, נפרס מתוך root directory: `/auth-api`.
5. `client` - React/Vite SPA, נפרס מתוך root directory: `/client`.

## סדר הקמה מדויק ב-Dashboard

1. צרו Project חדש ב-Railway.
2. הוסיפו Database מסוג PostgreSQL וקראו לשירות בדיוק: `Postgres`.
3. הוסיפו Database מסוג MongoDB וקראו לשירות בדיוק: `Mongo`.
4. צרו Shared Variables או Project Variables:
   - `JWT_SECRET` - מחרוזת ארוכה ואקראית, משותפת ל-`core-api` ול-`auth-api`.
   - `JWT_REFRESH_SECRET` - מחרוזת ארוכה ואקראית נוספת עבור refresh tokens ב-`auth-api`.
   - אין להעלות ערכים אלו ל-GitHub.
5. צרו שירות חדש מתוך GitHub עבור `core-api`.
   - Root Directory: `/core-api`
   - Start command: נלקח מ-`core-api/railway.toml` ומריץ `npm run start`.
   - Pre-deploy command: `npm run deploy:prepare`.
6. הגדירו ל-`core-api` Variables:
   ```text
   NODE_ENV=production
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   CLIENT_URL=https://temporary-client-url.example
   JWT_SECRET=${{JWT_SECRET}}
   ALLOW_MEMORY_FALLBACK=false
   ```
   בשלב זה `CLIENT_URL` זמני עד שיש דומיין סופי ל-client.
7. Deploy ל-`core-api`, ואז צרו לו Public Domain. שמרו את הכתובת, לדוגמה:
   ```text
   https://core-api-production.up.railway.app
   ```
8. צרו שירות חדש מתוך GitHub עבור `auth-api`.
   - Root Directory: `/auth-api`
   - Start command: נלקח מ-`auth-api/railway.toml` ומריץ `npm run start`.
9. הגדירו ל-`auth-api` Variables:
   ```text
   NODE_ENV=production
   MONGODB_URI=${{Mongo.MONGO_URL}}
   CLIENT_URL=https://temporary-client-url.example
   JWT_SECRET=${{JWT_SECRET}}
   JWT_REFRESH_SECRET=${{JWT_REFRESH_SECRET}}
   ADMIN_USERNAME=micha
   ADMIN_PASSWORD=<generate-manually-never-commit>
   ALLOW_MEMORY_FALLBACK=false
   ```
10. Deploy ל-`auth-api`, ואז צרו לו Public Domain. שמרו את הכתובת, לדוגמה:
    ```text
    https://auth-api-production.up.railway.app
    ```
11. צרו שירות חדש מתוך GitHub עבור `client`.
    - Root Directory: `/client`
    - Railway ישתמש ב-`client/Dockerfile`.
12. הגדירו ל-`client` Variables לפני ה-deploy:
    ```text
    VITE_CORE_API_URL=https://core-api-production.up.railway.app
    VITE_AUTH_API_URL=https://auth-api-production.up.railway.app
    VITE_MDA_MAP_URL=https://www.mdais.org/defibrillators
    ```
    משתני Vite מוטמעים בזמן build, לכן שינוי שלהם דורש redeploy ל-client.
13. Deploy ל-`client`, ואז צרו לו Public Domain. שמרו את הכתובת, לדוגמה:
    ```text
    https://dafedvarim-client-production.up.railway.app
    ```
14. חזרו ל-`core-api` ול-`auth-api` ועדכנו:
    ```text
    CLIENT_URL=https://dafedvarim-client-production.up.railway.app
    ```
15. בצעו Redeploy ל-`core-api` ול-`auth-api`.
16. בצעו Redeploy ל-`client` רק אם שיניתם את כתובות ה-API במשתני `VITE_*`.
17. בדקו בדפדפן:
    - פתיחת דף הבית.
    - refresh ישיר ל-`/admin`, `/register`, `/emergency` ללא 404.
    - התחברות מנהל.
    - יצירת הרשמה.
    - הרצת סימולציית חירום.

## פקודות ופעולות Production

### core-api

`core-api/railway.toml` מגדיר:

```text
preDeployCommand = "npm run deploy:prepare"
startCommand = "npm run start"
healthcheckPath = "/health"
```

`npm run deploy:prepare` מריץ:

```bash
npm run migrate:deploy
npm run seed:prod
```

ה-seed אידמפוטנטי:
- יוצר/מעדכן בדיוק 50 מכשירי סימולציה עם מזהים `DEV-001` עד `DEV-050`.
- לא מוחק הרשמות משתמשים.
- לא מוחק אירועי חירום.
- יוצר/מעדכן תוכן שיווקי בסיסי.

### auth-api

`auth-api` מתחבר ל-MongoDB דרך:

```text
MONGODB_URI=${{Mongo.MONGO_URL}}
```

בעלייה הוא יוצר משתמש מנהל רק אם אינו קיים:

```text
ADMIN_USERNAME=micha
ADMIN_PASSWORD=<generate-manually-never-commit>
```

refresh tokens נשמרים ב-MongoDB ונמחקים/מוחלפים בזמן refresh token rotation.

### client

`client/Dockerfile` בונה את Vite ומגיש את `dist` בעזרת Caddy.

`client/Caddyfile` כולל:

```text
try_files {path} /index.html
```

לכן refresh ישיר לנתיבי SPA כמו `/admin`, `/register`, `/emergency` לא יחזיר 404.

## בדיקות Health

לאחר יצירת הדומיינים:

```bash
curl https://core-api-production.up.railway.app/health
curl https://auth-api-production.up.railway.app/health
curl https://dafedvarim-client-production.up.railway.app/health
```

צפוי:
- `core-api`: `dbMode` צריך להיות `prisma`.
- `auth-api`: `dbMode` צריך להיות `mongo`.
- `client`: מחזיר `ok`.

## ערכים שאסור לשמור ב-GitHub

- `DATABASE_URL` אמיתי.
- `MONGODB_URI` אמיתי.
- `JWT_SECRET`.
- `JWT_REFRESH_SECRET`.
- `ADMIN_PASSWORD`.
- cookies, access tokens, refresh tokens או dumps של מסדי נתונים.

קבצי הדוגמה (`.env.example`, `.env.production.example`) מיועדים לתיעוד בלבד.
