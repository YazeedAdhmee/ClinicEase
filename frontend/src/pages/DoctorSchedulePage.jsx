// Doctor page: own appointments for one day or one week,
// and marking them COMPLETED or NO_SHOW after they start.
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'
import { addDaysText, formatDateTime, todayText } from '../utils/dates'

function DoctorSchedulePage() {
  const [date, setDate] = useState(todayText())
  const [view, setView] = useState('day') // 'day' or 'week'
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  // Increase this number to load the schedule again after a change.
  const [reloadCount, setReloadCount] = useState(0)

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
  }, [date, to, reloadCount])

  async function markStatus(appointment, status) {
    setMessage('')
    setError('')
    try {
      await apiRequest(`/appointments/${appointment.id}/status`, { method: 'PATCH', body: { status } })
      setMessage(`Appointment marked as ${status}.`)
      setReloadCount(reloadCount + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  // BR-07: only after the start time, and only while still BOOKED.
  function canMark(appointment) {
    return appointment.status === 'BOOKED' && new Date(appointment.startTime) <= new Date()
  }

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

      {message && <p className="success">{message}</p>}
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
              <th></th>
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
                <td>
                  {canMark(appointment) && (
                    <div className="actions">
                      <button
                        type="button"
                        className="button-small"
                        onClick={() => markStatus(appointment, 'COMPLETED')}
                      >
                        Completed
                      </button>
                      <button
                        type="button"
                        className="button-secondary button-small"
                        onClick={() => markStatus(appointment, 'NO_SHOW')}
                      >
                        No-show
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

export default DoctorSchedulePage
