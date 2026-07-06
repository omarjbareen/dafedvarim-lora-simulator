import { useEffect, useMemo, useState } from 'react'
import { useApi } from '../hooks/useApi'
import MapView from '../components/MapView'

type Device = {
  id: string
  deviceId: string
  ownerName: string
  batteryStatus: number
  locationLat: number
  locationLng: number
  availability: string
  lastLoraUpdate: string
  distance: number
  hasLora: boolean
}

type EmergencyResponse = {
  event: { id: string; radiusMeters: number }
  nearby: Device[]
}

const defaultLocation = { lat: 32.0897, lng: 34.7834 }
const routeWaypoints = [
  { lat: 32.0897, lng: 34.7834 },
  { lat: 32.0887, lng: 34.7864 },
  { lat: 32.0878, lng: 34.7891 },
  { lat: 32.0867, lng: 34.7922 },
]

export default function EmergencyPage() {
  const { request } = useApi()
  const [location, setLocation] = useState(defaultLocation)
  const [radius, setRadius] = useState(2000)
  const [devices, setDevices] = useState<Device[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'ready' | 'empty'>('idle')

  const selectedDevice = useMemo(() => devices.find((device) => device.id === selectedDeviceId) || null, [devices, selectedDeviceId])

  const runSimulation = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await request('/api/emergencies', {
        method: 'POST',
        body: JSON.stringify({ eventLocationLat: location.lat, eventLocationLng: location.lng, radiusMeters: radius }),
      })
      const response = data as EmergencyResponse
      setDevices(response.nearby)
      setStatus(response.nearby.length ? 'ready' : 'empty')
      if (response.nearby[0]) setSelectedDeviceId(response.nearby[0].id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה')
      setStatus('idle')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (devices.length) setSelectedDeviceId(devices[0].id)
  }, [devices])

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6 px-4 py-8 text-right sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-amber-600">סימולציית מצוקה</p>
            <h1 className="text-3xl font-semibold text-slate-900">הפעל קריאת מצוקה</h1>
          </div>
          <button onClick={() => { setDevices([]); setSelectedDeviceId(null); setStatus('idle'); setError(null) }} className="rounded-full border border-slate-300 px-4 py-2 text-sm">אפס</button>
        </div>
        <p className="text-slate-600">לוחצים על המפה, בוחרים רדיוס, שולחים בקשה לשרת הסימולציה, ומקבלים רשימת מכשירים קרובים.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="text-sm text-slate-700">רדיוס (מטר):</label>
          <input type="range" min="500" max="5000" step="500" value={radius} onChange={(event) => setRadius(Number(event.target.value))} className="w-48" />
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm">{radius} מטר</span>
          <button onClick={runSimulation} disabled={loading} className="rounded-full bg-rose-600 px-4 py-2 font-semibold text-white disabled:opacity-60">{loading ? 'מסנכרן...' : 'הפעל קריאת מצוקה'}</button>
        </div>
        {error ? <div className="mt-4 rounded-2xl bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
        {status === 'empty' ? <div className="mt-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-700">לא נמצאו מכשירים מתאימים בתוך הרדיוס שנבחר.</div> : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <MapView location={location} onLocationChange={(lat, lng) => setLocation({ lat, lng })} devices={devices} routeWaypoints={routeWaypoints} />
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-lg font-semibold text-slate-900">מכשירים קרובים</h2>
            {devices.length === 0 ? <p className="text-sm text-slate-500">בחרו נקודת אירוע על המפה, הגדירו רדיוס ולחצו על הפעל קריאת מצוקה.</p> : devices.map((device) => (
              <button key={device.id} onClick={() => setSelectedDeviceId(device.id)} className={`mb-2 w-full rounded-2xl border p-3 text-right ${selectedDeviceId === device.id ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{device.deviceId}</span>
                  <span className={`rounded-full px-2 py-1 text-xs ${device.batteryStatus < 20 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>{device.batteryStatus}%</span>
                </div>
                <div className="mt-2 text-sm text-slate-600">{device.ownerName}</div>
                <div className="text-xs text-slate-500">מרחק: {device.distance.toFixed(2)} ק"מ · עדכון: {new Date(device.lastLoraUpdate).toLocaleDateString('he-IL')}</div>
              </button>
            ))}
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-lg font-semibold text-slate-900">מסלול סימולציה</h2>
            <p className="text-sm text-slate-600">זהו מסלול דמוי-נסיעה, לא ניווט חי.</p>
            <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">
              {selectedDevice ? <div>מתנדב נבחר: {selectedDevice.ownerName} · {selectedDevice.deviceId}</div> : <div>לא נבחר מתנדב.</div>}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
