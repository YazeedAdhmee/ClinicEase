// Patient page: their upcoming and past appointments.
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'
import { formatDateTime } from '../utils/dates'

function MyAppointmentsPage() {
  const [scope, setScope] = useState('upcoming')
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    apiRequest(`/appointments/me?scope=${scope}`)
      .then((data) => setAppointments(data.appointments))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [scope])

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
            </tr>
          </thead>
          <tbody>
            {appointments.map((appointment) => (
              <tr key={appointment.id}>
                <td>{formatDateTime(appointment.startTime)}</td>
                <td>{appointment.doctor.fullName}</td>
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

export default MyAppointmentsPage
