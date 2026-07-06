import { useEffect, useState } from 'react'
import { useApi } from '../hooks/useApi'

const MDA_URL = import.meta.env.VITE_MDA_MAP_URL || 'https://www.mdais.org/defibrillators'

type MarketingContent = {
  heroTitle: string
  heroDescription: string
  loraExplanation: string
  ctaText: string
}

export default function HomePage() {
  const { request } = useApi()
  const [marketing, setMarketing] = useState<MarketingContent | null>(null)

  useEffect(() => {
    void request('/api/marketing').then((data) => setMarketing(data as MarketingContent))
  }, [request])

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-8 text-right sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold text-indigo-600">סימולציה חינוכית בלבד</p>
            <h1 className="max-w-full break-words text-3xl font-semibold leading-tight text-slate-900 sm:text-4xl">
              {marketing?.heroTitle || 'דפי בדרכים'}
            </h1>
          </div>
          <a href="/emergency" className="rounded-full bg-indigo-600 px-5 py-3 font-semibold text-white">
            {marketing?.ctaText || 'התחל סימולציה'}
          </a>
        </div>
        <p className="max-w-3xl text-lg leading-8 text-slate-700">{marketing?.heroDescription || 'סימולציה לחיפוש מכשירי דפיברילטור ניידים בסביבה.'}</p>
        <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700 md:grid-cols-3">
          <div>LoRa</div>
          <div>Mesh / Meshtastic</div>
          <div>הודעת התראה לנעזר/מתנדב</div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4">
            <h2 className="mb-2 font-semibold text-slate-900">זרימת סימולציה</h2>
            <p className="text-sm text-slate-600">קריאת מצוקה → שרת סימולציה → מכשירים קרובים → התראה → מסלול סימולציה</p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-4">
            <h2 className="mb-2 font-semibold text-slate-900">הצהרת לימודים</h2>
            <p className="text-sm text-slate-600">זהו פרויקט לימודי בלבד, לא רשת חירום אמיתית.</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="/register" className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">הרשמה</a>
          <a href="/emergency" className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white">פתח סימולציה</a>
        </div>
      </section>

      <section className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-[1.3fr_0.7fr]">
        <div>
          <h2 className="mb-3 text-xl font-semibold text-slate-900">מה זה LoRa?</h2>
          <p className="text-slate-700">{marketing?.loraExplanation || 'LoRa היא טכנולוגיה לרשתות תקשורת ארוכות טווח עם צריכת סוללה נמוכה.'}</p>
        </div>
        <a href={MDA_URL} target="_blank" rel="noreferrer" className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-right text-sm text-indigo-700">
          מפת מכשירי דפיברילטור קבועים של MDA
        </a>
      </section>
      <footer className="pb-8 text-sm text-slate-500">דפי בדרכים · סימולציה חינוכית · לא חיבור לשירותי חירום אמיתיים</footer>
    </main>
  )
}
