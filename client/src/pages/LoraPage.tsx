export default function LoraPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-4 py-8 text-right sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-semibold text-slate-900">LoRa ו-Mesh בסימולציה</h1>
        <p className="mt-3 text-slate-600">העמוד הזה מסביר את הרעיון המרכזי שמאחורי הפרויקט: תקשורת ארוכת-טווח עם צריכת סוללה נמוכה, בשילוב עם התראות דיגיטליות.</p>

        <div className="mt-6 rounded-2xl border border-slate-200 p-4">
          <h2 className="mb-3 font-semibold text-slate-900">איך זה עובד בפרויקט?</h2>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>• מכשיר LoRa שולח עדכוני מיקום וטעינת סוללה למערכת הסימולציה.</li>
            <li>• Meshtastic יכול להעביר הודעות דרך רשת Mesh מקומית, ללא תלות תמידית ברשת סלולרית.</li>
            <li>• Bluetooth יכול לחבר את המכשיר לטלפון ולהקל על שליחת/קבלת הודעות.</li>
            <li>• בפרויקט עתידי, Gateway יכול להעביר נתונים לשרת המרכזי.</li>
          </ul>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 p-4">
          <h2 className="mb-3 font-semibold text-slate-900">ציוד מומלץ לפרויקט</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">מודול LoRa 433MHz</h3>
              <p className="mt-2 text-sm text-slate-600">מתאים למי שרוצה לחקור תקשורת ארוכת-טווח עם צריכת סוללה נמוכה.</p>
              <a href="https://www.google.com/search?q=LoRa+module+433MHz" target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-medium text-indigo-600">חיפוש כללי</a>
              <p className="mt-3 text-xs font-semibold text-amber-700">יש לוודא תמיכה בתדר 433MHz לפני רכישה.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">משדר/מקלט Mesh</h3>
              <p className="mt-2 text-sm text-slate-600">מתאים למי שמעוניין לבדוק רשת Mesh בסיסית לשידור הודעות מקומי.</p>
              <a href="https://www.google.com/search?q=meshtastic+device" target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-medium text-indigo-600">חיפוש כללי</a>
              <p className="mt-3 text-xs font-semibold text-amber-700">יש לוודא תמיכה בתדר 433MHz לפני רכישה.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">מכשיר Bluetooth לטלפון</h3>
              <p className="mt-2 text-sm text-slate-600">מתאים למי שרוצה חיבור קל בין המכשיר לבין אפליקציה ניידת.</p>
              <a href="https://www.google.com/search?q=Bluetooth+module+for+phone" target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-medium text-indigo-600">חיפוש כללי</a>
              <p className="mt-3 text-xs font-semibold text-amber-700">יש לוודא תמיכה בתדר 433MHz לפני רכישה.</p>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 p-4">
          <h2 className="mb-3 font-semibold text-slate-900">הגדרה עתידית בקצרה</h2>
          <ol className="space-y-2 text-sm text-slate-600">
            <li>1. רכישת רכיב LoRa תואם 433MHz</li>
            <li>2. חיבור הרכיב לדפיברילטור או לנשא</li>
            <li>3. הגדרת Meshtastic וחיבור Bluetooth לטלפון</li>
            <li>4. רישום מזהה המכשיר באתר</li>
          </ol>
        </div>

        <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-semibold text-amber-700">זהו סימולטור אקדמי בלבד ואינו מחובר לציוד LoRa אמיתי, למד"א או לשירותי חירום.</p>
        </div>
      </section>
    </main>
  )
}
