// Admin page: set the weekly working hours of a doctor.
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// One row per weekday. "works" = false means the doctor is off that day.
function emptyWeek() {
  return DAY_NAMES.map((name, dayOfWeek) => ({
    dayOfWeek,
    works: false,
    startTime: '09:00',
    endTime: '17:00',
  }))
}

function AdminWorkingHoursPage() {
  const [doctors, setDoctors] = useState([])
  const [doctorId, setDoctorId] = useState('')
  const [week, setWeek] = useState(emptyWeek())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    apiRequest('/admin/doctors')
      .then((data) => {
        setDoctors(data.doctors)
        if (data.doctors.length > 0) {
          setDoctorId(String(data.doctors[0].id))
        }
      })
      .catch((err) => setError(err.message))
  }, [])

  // Load the saved hours of the chosen doctor into the 7 rows.
  useEffect(() => {
    if (!doctorId) {
      return
    }
    setLoading(true)
    setError('')
    setMessage('')
    apiRequest(`/admin/doctors/${doctorId}/working-hours`)
      .then((data) => {
        const newWeek = emptyWeek()
        for (const saved of data.workingHours) {
          newWeek[saved.dayOfWeek] = { ...saved, works: true }
        }
        setWeek(newWeek)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [doctorId])

  function updateDay(dayOfWeek, field, value) {
    setWeek(week.map((day) => (day.dayOfWeek === dayOfWeek ? { ...day, [field]: value } : day)))
  }

  async function handleSave() {
    // Validation before sending: start must be before end on working days.
    const workingDays = week.filter((day) => day.works)
    const wrongDay = workingDays.find((day) => day.startTime >= day.endTime)
    if (wrongDay) {
      setError(`${DAY_NAMES[wrongDay.dayOfWeek]}: start time must be before end time.`)
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const workingHours = workingDays.map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek, startTime, endTime }))
      await apiRequest(`/admin/doctors/${doctorId}/working-hours`, { method: 'PUT', body: { workingHours } })
      setMessage('Working hours saved.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <h1>Working hours</h1>

      <div className="toolbar">
        <label>
          Doctor
          <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            {doctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>{doctor.fullName} ({doctor.specialty})</option>
            ))}
          </select>
        </label>
      </div>

      {loading && <p className="muted">Loading working hours...</p>}

      {!loading && doctorId && (
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th>Works</th>
              <th>Start (UTC)</th>
              <th>End (UTC)</th>
            </tr>
          </thead>
          <tbody>
            {week.map((day) => (
              <tr key={day.dayOfWeek}>
                <td>{DAY_NAMES[day.dayOfWeek]}</td>
                <td>
                  <input
                    type="checkbox"
                    checked={day.works}
                    onChange={(e) => updateDay(day.dayOfWeek, 'works', e.target.checked)}
                  />
                </td>
                <td>
                  <input
                    type="time"
                    step="1800"
                    value={day.startTime}
                    disabled={!day.works}
                    onChange={(e) => updateDay(day.dayOfWeek, 'startTime', e.target.value)}
                  />
                </td>
                <td>
                  <input
                    type="time"
                    step="1800"
                    value={day.endTime}
                    disabled={!day.works}
                    onChange={(e) => updateDay(day.dayOfWeek, 'endTime', e.target.value)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
      <p className="muted">Times must be on the hour or half hour. Each slot is 30 minutes.</p>
      <button type="button" onClick={handleSave} disabled={saving || !doctorId}>
        {saving ? 'Saving...' : 'Save working hours'}
      </button>
    </section>
  )
}

export default AdminWorkingHoursPage
