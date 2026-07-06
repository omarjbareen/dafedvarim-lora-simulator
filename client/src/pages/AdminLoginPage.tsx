import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await login(form.username, form.password)
      navigate('/admin')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-6 px-4 py-8 text-right sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-semibold text-slate-900">כניסת מנהל</h1>
        <p className="mt-3 text-slate-600">התחבר לממשק הניהול של הסימולציה עם שם משתמש וסיסמה.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block text-sm text-slate-700">
            שם משתמש
            <input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm text-slate-700">
            סיסמה
            <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <button disabled={loading} className="rounded-full bg-indigo-600 px-5 py-2 font-semibold text-white disabled:opacity-60">{loading ? 'מתחבר...' : 'התחבר'}</button>
          <p className="text-xs text-slate-500">לבדיקה אקדמית בלבד: שם משתמש micha | סיסמה 1234</p>
        </form>
      </section>
    </main>
  )
}
