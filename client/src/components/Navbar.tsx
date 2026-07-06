import { Link } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'דף הבית' },
  { to: '/emergency', label: 'סימולציה' },
  { to: '/register', label: 'הרשמה' },
  { to: '/lora', label: 'LoRa' },
  { to: '/admin/login', label: 'כניסת מנהל' },
]

export default function Navbar() {
  return (
    <nav className="w-full border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-3 text-right sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link
          to="/"
          className="inline-flex max-w-full items-center text-lg font-semibold leading-tight text-slate-800"
        >
          דפי בדרכים
        </Link>
        <div className="flex flex-wrap justify-start gap-2 text-sm sm:justify-end">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-full px-3 py-2 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  )
}
