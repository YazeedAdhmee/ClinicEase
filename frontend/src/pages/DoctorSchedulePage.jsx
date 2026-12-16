// Doctor page: own appointments for one day or one week.
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'
import { addDaysText, formatDateTime, todayText } from '../utils/dates'

function DoctorSchedulePage() {
  const [date, setDate] = useState(todayText())
  const [view, setView] = useState('day') // 'day' or 'week'
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Week view: the chosen date and the 6 days after it.
  const to = view === 'week' && date ? addDaysText(date, 6) : date

  useEffect(() => {
    if (!date) {
      return
    }
    setLoading(true)
    setError('')
    apiRequest(`/doctor/schedule?from=${date}&to=${to}`)
      .then((data) => setAppointments(data.appointments))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [date, to])

  return (
    <section>
      <h1>My schedule</h1>

      <div className="toolbar">
        <label>
          {view === 'week' ? 'Week starting' : 'Day'}
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <button
          type="button"
          className={view === 'day' ? '' : 'button-secondary'}
          onClick={() => setView('day')}
        >
          Day
        </button>
        <button
          type="button"
          className={view === 'week' ? '' : 'button-secondary'}
          onClick={() => setView('week')}
        >
          Week
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {!date && <p className="muted">Choose a date.</p>}
      {date && loading && <p className="muted">Loading schedule...</p>}
      {!loading && !error && appointments.length === 0 && (
        <p className="muted">No appointments in this period.</p>
      )}

      {!loading && appointments.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Date and time (UTC)</th>
              <th>Patient</th>
              <th>Phone</th>
              <th>Service</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((appointment) => (
              <tr key={appointment.id}>
                <td>{formatDateTime(appointment.startTime)}</td>
                <td>{appointment.patient.fullName}</td>
                <td>{appointment.patient.phone || '-'}</td>
                <td>{appointment.service.name}</td>
                <td><span className={`badge badge-${appointment.status}`}>{appointment.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

export default DoctorSchedulePage
