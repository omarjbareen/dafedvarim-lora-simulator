import { useState, type FormEvent } from 'react'
import { useApi } from '../hooks/useApi'

type RegistrationType = 'mobile_defib_lora' | 'mobile_defib_no_lora' | 'lora_only' | ''
type LoraDeviceType = 'רכיב LoRa תואם Meshtastic בתדר 433MHz' | 'רכיב LoRa נייד עם GPS' | 'Gateway / Repeater' | 'אחר' | ''

type DemoLocation = {
  label: string
  value: string
  lat: number
  lng: number
}

const demoLocations: DemoLocation[] = [
  { label: 'מרכז העיר', value: 'center', lat: 32.0853, lng: 34.7818 },
  { label: 'רמת גן', value: 'ramat-gan', lat: 32.0827, lng: 34.8101 },
  { label: 'חיפה', value: 'haifa', lat: 32.7940, lng: 34.9896 },
]

const loraDeviceTypes: Exclude<LoraDeviceType, ''>[] = [
  'רכיב LoRa תואם Meshtastic בתדר 433MHz',
  'רכיב LoRa נייד עם GPS',
  'Gateway / Repeater',
  'אחר',
]

export default function RegisterPage() {
  const { request } = useApi()
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    mobileNumber: '',
    registrationType: '' as RegistrationType,
    loraDeviceType: '' as LoraDeviceType,
    loraCustomModel: '',
    loraDeviceId: '',
    batteryPercentage: '',
    notes: '',
    location: demoLocations[0].value,
  })
  const [validationMessage, setValidationMessage] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const selectedLocation = demoLocations.find((item) => item.value === form.location) || demoLocations[0]
  const selectedTypeIncludesLora = form.registrationType === 'mobile_defib_lora' || form.registrationType === 'lora_only'

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setStatus(null)
    setValidationMessage(null)

    if (!form.firstName.trim()) {
      setValidationMessage('יש להזין שם פרטי.')
      setLoading(false)
      return
    }
    if (!form.mobileNumber.trim()) {
      setValidationMessage('יש להזין מספר נייד.')
      setLoading(false)
      return
    }
    if (!form.registrationType) {
      setValidationMessage('יש לבחור סוג הרשמה.')
      setLoading(false)
      return
    }

    if (selectedTypeIncludesLora) {
      if (!form.loraDeviceType) {
        setValidationMessage('יש לבחור סוג / דגם רכיב LoRa.')
        setLoading(false)
        return
      }
      if (form.loraDeviceType === 'אחר' && !form.loraCustomModel.trim()) {
        setValidationMessage('יש להזין שם או דגם הרכיב האחר.')
        setLoading(false)
        return
      }
      if (!form.loraDeviceId.trim()) {
        setValidationMessage('יש להזין מזהה מכשיר LoRa.')
        setLoading(false)
        return
      }
    }

    if ((form.registrationType === 'mobile_defib_lora' || form.registrationType === 'mobile_defib_no_lora') && !form.batteryPercentage) {
      setValidationMessage('יש להזין אחוז סוללה.')
      setLoading(false)
      return
    }

    try {
      await request('/api/registrations', {
        method: 'POST',
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          mobileNumber: form.mobileNumber.trim(),
          registrationType: form.registrationType,
          loraDeviceType: selectedTypeIncludesLora ? form.loraDeviceType : undefined,
          loraCustomModel: selectedTypeIncludesLora ? form.loraCustomModel.trim() : undefined,
          loraDeviceId: form.loraDeviceId.trim(),
          batteryStatus: form.batteryPercentage ? Number(form.batteryPercentage) : undefined,
          locationLat: selectedLocation.lat,
          locationLng: selectedLocation.lng,
          notes: form.notes.trim(),
        }),
      })
      setStatus('ההרשמה נשמרה במערכת הסימולציה.')
      setForm({
        firstName: '',
        lastName: '',
        mobileNumber: '',
        registrationType: '' as RegistrationType,
        loraDeviceType: '' as LoraDeviceType,
        loraCustomModel: '',
        loraDeviceId: '',
        batteryPercentage: '',
        notes: '',
        location: demoLocations[0].value,
      })
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'שגיאה בהרשמה')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-4 py-8 text-right sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-semibold text-slate-900">הרשמה למערכת סימולציה</h1>
        <p className="mt-3 text-slate-600">הכנס את פרטיך כדי להירשם כמתנדב או כבעל רכיב LoRa פוטנציאלי.</p>
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-700">
            שם פרטי
            <input required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm text-slate-700">
            שם משפחה
            <input value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm text-slate-700">
            מספר נייד
            <input required value={form.mobileNumber} onChange={(event) => setForm({ ...form, mobileNumber: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm text-slate-700">
            סוג הרשמה
            <select required value={form.registrationType} onChange={(event) => {
              const registrationType = event.target.value as RegistrationType
              const includesLora = registrationType === 'mobile_defib_lora' || registrationType === 'lora_only'
              setForm({
                ...form,
                registrationType,
                loraDeviceType: includesLora ? form.loraDeviceType : '',
                loraCustomModel: includesLora ? form.loraCustomModel : '',
                loraDeviceId: includesLora ? form.loraDeviceId : '',
              })
            }} className="mt-1 w-full rounded-2xl border border-slate-300 bg-white px-3 py-2">
              <option value="">בחרו סוג</option>
              <option value="mobile_defib_lora">דפיברילטור נייד עם LoRa</option>
              <option value="mobile_defib_no_lora">דפיברילטור נייד ללא LoRa</option>
              <option value="lora_only">בעל LoRa בלבד</option>
            </select>
          </label>

          {selectedTypeIncludesLora ? (
            <>
              <label className="text-sm text-slate-700">
                סוג / דגם רכיב LoRa
                <select required value={form.loraDeviceType} onChange={(event) => {
                  const loraDeviceType = event.target.value as LoraDeviceType
                  setForm({ ...form, loraDeviceType, loraCustomModel: loraDeviceType === 'אחר' ? form.loraCustomModel : '' })
                }} className="mt-1 w-full rounded-2xl border border-slate-300 bg-white px-3 py-2">
                  <option value="">בחרו סוג / דגם</option>
                  {loraDeviceTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>

              {form.loraDeviceType === 'אחר' ? (
                <label className="text-sm text-slate-700">
                  שם או דגם הרכיב האחר
                  <input required value={form.loraCustomModel} onChange={(event) => setForm({ ...form, loraCustomModel: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
                </label>
              ) : null}

              <label className="text-sm text-slate-700">
                מזהה מכשיר LoRa (DevEUI / מזהה ייחודי)
                <input required value={form.loraDeviceId} onChange={(event) => setForm({ ...form, loraDeviceId: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
              </label>
            </>
          ) : null}

          {(form.registrationType === 'mobile_defib_lora' || form.registrationType === 'mobile_defib_no_lora') ? (
            <label className="text-sm text-slate-700">
              אחוז סוללה
              <input type="number" min="0" max="100" value={form.batteryPercentage} onChange={(event) => setForm({ ...form, batteryPercentage: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 px-3 py-2" />
            </label>
          ) : null}

          <label className="text-sm text-slate-700 md:col-span-2">
            מיקום דמו
            <select value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} className="mt-1 w-full rounded-2xl border border-slate-300 bg-white px-3 py-2">
              {demoLocations.map((location) => (
                <option key={location.value} value={location.value}>{location.label}</option>
              ))}
            </select>
          </label>

          <label className="md:col-span-2 text-sm text-slate-700">
            הערות
            <textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="mt-1 min-h-24 w-full rounded-2xl border border-slate-300 px-3 py-2" />
          </label>

          {validationMessage ? <div className="md:col-span-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-700">{validationMessage}</div> : null}

          <div className="md:col-span-2 flex flex-wrap items-center gap-3">
            <button disabled={loading} className="rounded-full bg-emerald-600 px-5 py-2 font-semibold text-white disabled:opacity-60">{loading ? 'שולח...' : 'שלח הרשמה'}</button>
            {status ? <span className={`text-sm ${status.includes('נשמרה') ? 'text-emerald-700' : 'text-slate-600'}`}>{status}</span> : null}
          </div>
        </form>
      </section>
    </main>
  )
}
