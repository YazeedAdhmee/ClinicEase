// Patient page: their upcoming and past appointments, with cancel and reschedule.
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'
import RescheduleForm from '../components/RescheduleForm'
import { formatDateTime } from '../utils/dates'

function MyAppointmentsPage() {
  const [scope, setScope] = useState('upcoming')
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  // Increase this number to load the list again after a change.
  const [reloadCount, setReloadCount] = useState(0)
  // The appointment whose reschedule form is open (or null).
  const [rescheduling, setRescheduling] = useState(null)

  useEffect(() => {
    setLoading(true)
    setError('')
    apiRequest(`/appointments/me?scope=${scope}`)
      .then((data) => setAppointments(data.appointments))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [scope, reloadCount])

  async function handleCancel(appointment) {
    if (!window.confirm('Cancel this appointment?')) {
      return
    }
    setMessage('')
    setError('')
    try {
      await apiRequest(`/appointments/${appointment.id}/cancel`, { method: 'PATCH' })
      setMessage('Appointment cancelled.')
      setReloadCount(reloadCount + 1)
    } catch (err) {
      // e.g. less than 2 hours before the start (BR-05)
      setError(err.message)
    }
  }

  function handleRescheduled() {
    setRescheduling(null)
    setMessage('Appointment moved to the new time.')
    setReloadCount(reloadCount + 1)
  }

  return (
    <section>
      <h1>My appointments</h1>

      <div className="toolbar">
        <button
          type="button"
          className={scope === 'upcoming' ? '' : 'button-secondary'}
          onClick={() => setScope('upcoming')}
        >
          Upcoming
        </button>
        <button
          type="button"
          className={scope === 'past' ? '' : 'button-secondary'}
          onClick={() => setScope('past')}
        >
          Past
        </button>
      </div>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading appointments...</p>}
      {!loading && !error && appointments.length === 0 && (
        <p className="muted">No {scope} appointments.</p>
      )}

      {!loading && appointments.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Date and time (UTC)</th>
              <th>Doctor</th>
              <th>Service</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((appointment) => (
              <tr key={appointment.id}>
                <td>{formatDateTime(appointment.startTime)}</td>
                <td>{appointment.doctor.fullName}</td>
                <td>{appointment.service.name}</td>
                <td><span className={`badge badge-${appointment.status}`}>{appointment.status}</span></td>
                <td>
                  {scope === 'upcoming' && appointment.status === 'BOOKED' && (
                    <div className="actions">
                      <button
                        type="button"
                        className="button-secondary button-small"
                        onClick={() => handleCancel(appointment)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="button-secondary button-small"
                        onClick={() => setRescheduling(appointment)}
                      >
                        Reschedule
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rescheduling && (
        <RescheduleForm
          key={rescheduling.id}
          appointment={rescheduling}
          onDone={handleRescheduled}
          onClose={() => setRescheduling(null)}
        />
      )}
      <p className="muted">You can cancel or reschedule up to 2 hours before an appointment starts.</p>
    </section>
  )
}

export default MyAppointmentsPage
