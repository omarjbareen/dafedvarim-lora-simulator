import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useApi } from '../hooks/useApi'

type Device = {
  id: string
  deviceId: string
  ownerName: string
  ownerPhone: string
  batteryStatus: number
  availability: string
  registrationType: string
  hasLora: boolean
  isActive: boolean
  loraDeviceType?: string | null
  loraCustomModel?: string | null
}

type Registration = {
  id: string
  firstName: string
  lastName?: string | null
  mobileNumber: string
  registrationType: string
  loraDeviceId?: string | null
  loraDeviceType?: string | null
  loraCustomModel?: string | null
  status: string
}

type MarketingContent = {
  heroTitle: string
  heroDescription: string
  loraExplanation: string
  ctaText: string
}

function getLoraModelLabel(item: { loraDeviceType?: string | null; loraCustomModel?: string | null }) {
  if (!item.loraDeviceType) return null
  if (item.loraDeviceType === 'אחר' && item.loraCustomModel) return item.loraCustomModel
  return item.loraDeviceType
}

export default function AdminDashboardPage() {
  const navigate = useNavigate()
  const { user, logout, accessToken } = useAuth()
  const { request } = useApi()
  const [devices, setDevices] = useState<Device[]>([])
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [marketing, setMarketing] = useState<MarketingContent>({ heroTitle: '', heroDescription: '', loraExplanation: '', ctaText: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)

  const authHeaders = { Authorization: `Bearer ${accessToken}` }

  const loadDashboard = async () => {
    setLoading(true)
    setError(null)
    try {
      const [devicesData, registrationsData, marketingData] = await Promise.all([
        request('/api/admin/devices', { headers: authHeaders }),
        request('/api/admin/registrations', { headers: authHeaders }),
        request('/api/marketing'),
      ])
      setDevices(devicesData as Device[])
      setRegistrations(registrationsData as Registration[])
      setMarketing(marketingData as MarketingContent)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const [devicesData, registrationsData, marketingData] = await Promise.all([
          request('/api/admin/devices', { headers: authHeaders }),
          request('/api/admin/registrations', { headers: authHeaders }),
          request('/api/marketing'),
        ])
        if (cancelled) return
        setDevices(devicesData as Device[])
        setRegistrations(registrationsData as Registration[])
        setMarketing(marketingData as MarketingContent)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Request failed')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    if (accessToken) void load()
    return () => {
      cancelled = true
    }
  }, [accessToken, request])

  const onLogout = async () => {
    await logout()
    navigate('/admin/login')
  }

  const updateDevice = async (device: Device, data: Partial<Device>) => {
    if (!accessToken) return
    setActionMessage(null)
    try {
      await request(`/api/admin/devices/${device.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(data),
      })
      await loadDashboard()
      setActionMessage('המכשיר עודכן.')
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'שגיאה בעדכון מכשיר')
    }
  }

  const deleteDevice = async (device: Device) => {
    if (!accessToken) return
    setActionMessage(null)
    try {
      await request(`/api/admin/devices/${device.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      })
      await loadDashboard()
      setActionMessage('המכשיר נמחק.')
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'שגיאה במחיקת מכשיר')
    }
  }

  const updateRegistrationStatus = async (registration: Registration, status: string) => {
    if (!accessToken) return
    setActionMessage(null)
    try {
      await request(`/api/admin/registrations/${registration.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ status }),
      })
      await loadDashboard()
      setActionMessage('ההרשמה עודכנה.')
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'שגיאה בעדכון הרשמה')
    }
  }

  const deleteRegistration = async (registration: Registration) => {
    if (!accessToken) return
    setActionMessage(null)
    try {
      await request(`/api/admin/registrations/${registration.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      })
      await loadDashboard()
      setActionMessage('ההרשמה נמחקה.')
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'שגיאה במחיקת הרשמה')
    }
  }

  const saveMarketing = async () => {
    if (!accessToken) return
    setActionMessage(null)
    try {
      await request('/api/marketing', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(marketing),
      })
      await loadDashboard()
      setActionMessage('תוכן השיווק עודכן.')
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'שגיאה בעדכון תוכן')
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6 px-4 py-8 text-right sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-indigo-600">לוח ניהול</p>
            <h1 className="text-3xl font-semibold text-slate-900">שלום, {user?.username || 'מנהל'}</h1>
          </div>
          <button onClick={onLogout} className="rounded-full border border-slate-300 px-4 py-2 text-sm">התנתק</button>
        </div>
        <p className="mt-3 text-slate-600">מסך זה מציג רשימות סימולציה של מכשירים והרשמות שנאספו מהמערכת.</p>
        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
        {actionMessage ? <p className="mt-3 text-sm text-emerald-700">{actionMessage}</p> : null}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">מכשירים</h2>
          {loading && devices.length === 0 ? <div className="text-sm text-slate-500">טוען...</div> : devices.map((device) => (
            <div key={device.id} className="mb-2 rounded-2xl border border-slate-200 p-3 text-sm text-slate-700">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{device.deviceId}</span>
                <span className={`rounded-full px-2 py-1 text-xs ${device.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{device.isActive ? device.availability : 'inactive'}</span>
              </div>
              <div className="mt-1">בעלים: {device.ownerName}</div>
              <div>טלפון: {device.ownerPhone}</div>
              <div>מצבר: {device.batteryStatus}% · LoRa: {device.hasLora ? 'כן' : 'לא'}</div>
              {getLoraModelLabel(device) ? <div>סוג LoRa: {getLoraModelLabel(device)}</div> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => void updateDevice(device, { isActive: !device.isActive, availability: device.isActive ? 'inactive' : 'available' })} className="rounded-full border border-slate-300 px-3 py-1 text-xs">
                  {device.isActive ? 'השבת' : 'הפעל'}
                </button>
                <button onClick={() => void updateDevice(device, { availability: device.availability === 'available' ? 'busy' : 'available' })} className="rounded-full border border-slate-300 px-3 py-1 text-xs">
                  שנה זמינות
                </button>
                <button onClick={() => void deleteDevice(device)} className="rounded-full border border-rose-200 px-3 py-1 text-xs text-rose-700">
                  מחק
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">ההרשמות האחרונות</h2>
          {loading && registrations.length === 0 ? <div className="text-sm text-slate-500">טוען...</div> : null}
          {registrations.map((registration) => (
            <div key={registration.id} className="mb-2 rounded-2xl border border-slate-200 p-3 text-sm text-slate-700">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{registration.firstName} {registration.lastName}</span>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{registration.status}</span>
              </div>
              <div className="mt-1">טלפון: {registration.mobileNumber}</div>
              <div>סוג: {registration.registrationType}</div>
              {getLoraModelLabel(registration) ? <div>סוג LoRa: {getLoraModelLabel(registration)}</div> : null}
              {registration.loraDeviceId ? <div>מזהה LoRa: {registration.loraDeviceId}</div> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <select value={registration.status} onChange={(event) => void updateRegistrationStatus(registration, event.target.value)} className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs">
                  <option value="pending">pending</option>
                  <option value="approved">approved</option>
                  <option value="rejected">rejected</option>
                </select>
                <button onClick={() => void deleteRegistration(registration)} className="rounded-full border border-rose-200 px-3 py-1 text-xs text-rose-700">
                  מחק
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">ניהול תוכן שיווקי</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm text-slate-700">
            כותרת ראשית
            <input value={marketing.heroTitle} onChange={(event) => setMarketing({ ...marketing, heroTitle: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm text-slate-700">
            טקסט כפתור
            <input value={marketing.ctaText} onChange={(event) => setMarketing({ ...marketing, ctaText: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm text-slate-700 md:col-span-2">
            תיאור ראשי
            <textarea value={marketing.heroDescription} onChange={(event) => setMarketing({ ...marketing, heroDescription: event.target.value })} className="mt-1 min-h-20 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm text-slate-700 md:col-span-2">
            הסבר LoRa
            <textarea value={marketing.loraExplanation} onChange={(event) => setMarketing({ ...marketing, loraExplanation: event.target.value })} className="mt-1 min-h-20 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>
        </div>
        <button onClick={() => void saveMarketing()} className="mt-4 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">שמור תוכן</button>
      </section>
    </main>
  )
}
