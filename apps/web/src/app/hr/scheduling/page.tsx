'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { hrApi } from '@/lib/hr-api'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const STATION_COLOR: Record<string, string> = { kitchen: 'bg-orange-100 text-orange-700', bar: 'bg-purple-100 text-purple-700', pos: 'bg-blue-100 text-blue-700', default: 'bg-gray-100 text-gray-600' }

function getMondayOf(date: Date) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  return d.toISOString().slice(0, 10)
}

export default function SchedulingPage() {
  const router = useRouter()
  const [outletId, setOutletId] = useState('')
  const [weekStart, setWeekStart] = useState(() => getMondayOf(new Date()))
  const [schedule, setSchedule] = useState<any>(null)
  const [summary, setSummary] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [showAddShift, setShowAddShift] = useState(false)
  const [shiftForm, setShiftForm] = useState({ employeeId: '', shiftDate: weekStart, startTime: '09:00', endTime: '17:00', breakMins: '30', stationType: '' })

  useEffect(() => { if (!getAccessToken()) router.replace('/login' as any) }, [router])

  async function load() {
    if (!outletId) return
    const token = getAccessToken()!
    setLoading(true)
    try {
      const [sched, summ] = await Promise.all([
        hrApi.schedules.getWeek(outletId, weekStart, token),
        hrApi.schedules.summary(outletId, weekStart, token),
      ])
      setSchedule(sched)
      setSummary(summ)
    } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [outletId, weekStart])

  async function createSchedule() {
    const token = getAccessToken()!
    try { await hrApi.schedules.create(outletId, weekStart, token); load() } catch (e: any) { setMsg(e.message) }
  }

  async function addShift(e: React.FormEvent) {
    e.preventDefault()
    const token = getAccessToken()!
    try {
      await hrApi.schedules.addShift(schedule.id, { ...shiftForm, breakMins: +shiftForm.breakMins }, token)
      setMsg('Shift added'); setShowAddShift(false); load()
    } catch (e: any) { setMsg(e.message) }
  }

  async function publish() {
    const token = getAccessToken()!
    try { await hrApi.schedules.publish(schedule.id, token); setMsg('Schedule published'); load() } catch (e: any) { setMsg(e.message) }
  }

  async function removeShift(shiftId: string) {
    const token = getAccessToken()!
    try { await hrApi.schedules.removeShift(shiftId, token); load() } catch (e: any) { setMsg(e.message) }
  }

  function prevWeek() {
    const d = new Date(weekStart); d.setDate(d.getDate() - 7); setWeekStart(d.toISOString().slice(0, 10))
  }
  function nextWeek() {
    const d = new Date(weekStart); d.setDate(d.getDate() + 7); setWeekStart(d.toISOString().slice(0, 10))
  }

  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10)
  })

  const shiftsByDay = weekDates.reduce((acc, date) => {
    acc[date] = (schedule?.shifts ?? []).filter((s: any) => s.shiftDate.slice(0, 10) === date)
    return acc
  }, {} as Record<string, any[]>)

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-end flex-wrap">
        <div>
          <label className="text-xs text-gray-500 block">Outlet ID</label>
          <input value={outletId} onChange={(e) => setOutletId(e.target.value)} placeholder="outlet-uuid" className="border rounded px-2 py-1 text-sm w-64" />
        </div>
        <div className="flex items-center gap-2">
          <button onClick={prevWeek} className="px-2 py-1 rounded bg-gray-100 text-gray-700 text-sm">‹</button>
          <span className="text-sm font-medium">{new Date(weekStart).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <button onClick={nextWeek} className="px-2 py-1 rounded bg-gray-100 text-gray-700 text-sm">›</button>
        </div>
      </div>

      {msg && <div className="text-sm text-blue-700 bg-blue-50 rounded p-2">{msg}</div>}

      {!schedule && outletId && !loading && (
        <div className="text-center py-8">
          <p className="text-gray-500 text-sm mb-3">No schedule for this week yet.</p>
          <button onClick={createSchedule} className="bg-indigo-600 text-white px-4 py-2 rounded text-sm">Create Schedule</button>
        </div>
      )}

      {schedule && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${schedule.publishedAt ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                {schedule.publishedAt ? `Published ${new Date(schedule.publishedAt).toLocaleDateString('en-MY')}` : 'Draft'}
              </span>
            </div>
            <div className="flex gap-2">
              {!schedule.publishedAt && <button onClick={() => setShowAddShift(!showAddShift)} className="bg-green-600 text-white px-3 py-1 rounded text-sm">{showAddShift ? 'Cancel' : '+ Add Shift'}</button>}
              {!schedule.publishedAt && <button onClick={publish} className="bg-indigo-600 text-white px-3 py-1 rounded text-sm">Publish Schedule</button>}
            </div>
          </div>

          {showAddShift && (
            <form onSubmit={addShift} className="bg-gray-50 rounded p-4 grid grid-cols-3 gap-3">
              <div><label className="text-xs text-gray-500 block">Employee ID*</label><input value={shiftForm.employeeId} onChange={(e) => setShiftForm({ ...shiftForm, employeeId: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" /></div>
              <div><label className="text-xs text-gray-500 block">Shift Date*</label><input type="date" value={shiftForm.shiftDate} onChange={(e) => setShiftForm({ ...shiftForm, shiftDate: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" /></div>
              <div><label className="text-xs text-gray-500 block">Station</label>
                <select value={shiftForm.stationType} onChange={(e) => setShiftForm({ ...shiftForm, stationType: e.target.value })} className="border rounded px-2 py-1 text-sm w-full">
                  <option value="">Any</option><option value="kitchen">Kitchen</option><option value="bar">Bar</option><option value="pos">POS</option>
                </select>
              </div>
              <div><label className="text-xs text-gray-500 block">Start Time</label><input type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" /></div>
              <div><label className="text-xs text-gray-500 block">End Time</label><input type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" /></div>
              <div><label className="text-xs text-gray-500 block">Break (mins)</label><input type="number" value={shiftForm.breakMins} onChange={(e) => setShiftForm({ ...shiftForm, breakMins: e.target.value })} className="border rounded px-2 py-1 text-sm w-full" /></div>
              <div className="col-span-3 flex justify-end"><button type="submit" className="bg-green-600 text-white px-4 py-1 rounded text-sm">Add Shift</button></div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  {weekDates.map((date, i) => (
                    <th key={date} className="border p-2 text-center bg-gray-50 text-xs font-medium">
                      <div>{DAYS[i]}</div>
                      <div className="text-gray-500">{new Date(date).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {weekDates.map((date) => (
                    <td key={date} className="border p-1 align-top min-w-[140px]">
                      {shiftsByDay[date]?.map((shift: any) => {
                        const stationKey = shift.stationType ?? 'default'
                        const color = STATION_COLOR[stationKey] ?? STATION_COLOR.default
                        return (
                          <div key={shift.id} className={`rounded p-1.5 mb-1 text-xs ${color}`}>
                            <div className="font-medium truncate">{shift.employee?.fullName}</div>
                            <div>{shift.startTime}–{shift.endTime}</div>
                            {shift.stationType && <div className="text-xs opacity-75">{shift.stationType}</div>}
                            {!schedule.publishedAt && (
                              <button onClick={() => removeShift(shift.id)} className="text-red-400 hover:text-red-600 text-xs mt-0.5">✕</button>
                            )}
                          </div>
                        )
                      })}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {summary.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Weekly Hours Summary</p>
              <table className="w-full text-sm">
                <thead><tr className="border-b text-left text-gray-500 text-xs"><th className="pb-1">Employee</th><th className="pb-1 text-right">Shifts</th><th className="pb-1 text-right">Scheduled Hours</th></tr></thead>
                <tbody>
                  {summary.map((s: any) => (
                    <tr key={s.employeeId} className="border-b hover:bg-gray-50">
                      <td className="py-1.5">{s.name} <span className="text-xs text-gray-400">{s.empNumber}</span></td>
                      <td className="py-1.5 text-right text-gray-500">{s.shifts}</td>
                      <td className={`py-1.5 text-right font-mono ${s.totalScheduledHours > 48 ? 'text-red-600 font-bold' : ''}`}>{s.totalScheduledHours}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
