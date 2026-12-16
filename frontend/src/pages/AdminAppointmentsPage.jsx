// Admin page: all appointments with filters, and cancel.
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'
import { formatDateTime } from '../utils/dates'

const STATUSES = ['BOOKED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']

function AdminAppointmentsPage() {
  const [doctors, setDoctors] = useState([])
  const [filters, setFilters] = useState({ date: '', doctorId: '', status: '' })
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  // Doctors for the filter dropdown.
  useEffect(() => {
    apiRequest('/admin/doctors')
      .then((data) => setDoctors(data.doctors))
      .catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    // Only send the filters that have a value.
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value)
    }
    setLoading(true)
    setError('')
    apiRequest(`/admin/appointments?${params}`)
      .then((data) => setAppointments(data.appointments))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [filters, reloadCount])

  function updateFilter(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value })
  }

  async function handleCancel(appointment) {
    if (!window.confirm(`Cancel the appointment of ${appointment.patient.fullName}?`)) {
      return
    }
    setMessage('')
    setError('')
    try {
      await apiRequest(`/appointments/${appointment.id}/cancel`, { method: 'PATCH' })
      setMessage('Appointment cancelled.')
      setReloadCount(reloadCount + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  // Admin may cancel BOOKED appointments until they start (BR-05).
  function canCancel(appointment) {
    return appointment.status === 'BOOKED' && new Date(appointment.startTime) > new Date()
  }

  return (
    <section>
      <h1>All appointments</h1>

      <div className="toolbar">
        <label>
          Date
          <input type="date" name="date" value={filters.date} onChange={updateFilter} />
        </label>
        <label>
          Doctor
          <select name="doctorId" value={filters.doctorId} onChange={updateFilter}>
            <option value="">All doctors</option>
            {doctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>{doctor.fullName}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select name="status" value={filters.status} onChange={updateFilter}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="button-secondary"
          onClick={() => setFilters({ date: '', doctorId: '', status: '' })}
        >
          Clear filters
        </button>
      </div>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading appointments...</p>}
      {!loading && !error && appointments.length === 0 && (
        <p className="muted">No appointments match these filters.</p>
      )}

      {!loading && appointments.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Date and time (UTC)</th>
              <th>Patient</th>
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
                <td>{appointment.patient.fullName}</td>
                <td>{appointment.doctor.fullName}</td>
                <td>{appointment.service.name}</td>
                <td><span className={`badge badge-${appointment.status}`}>{appointment.status}</span></td>
                <td>
                  {canCancel(appointment) && (
                    <button
                      type="button"
                      className="button-secondary button-small"
                      onClick={() => handleCancel(appointment)}
                    >
                      Cancel
                    </button>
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

export default AdminAppointmentsPage
