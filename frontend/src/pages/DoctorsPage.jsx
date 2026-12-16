// Home page: browse doctors and filter them by service and specialty.
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { apiRequest } from '../api/client'

function DoctorsPage() {
  const [services, setServices] = useState([])
  const [doctors, setDoctors] = useState([])
  const [serviceId, setServiceId] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load the services once, for the filter dropdown.
  useEffect(() => {
    apiRequest('/services')
      .then((data) => setServices(data.services))
      .catch((err) => setError(err.message))
  }, [])

  // Load the doctors again whenever a filter changes.
  useEffect(() => {
    const params = new URLSearchParams()
    if (serviceId) params.set('serviceId', serviceId)
    if (specialty.trim()) params.set('specialty', specialty.trim())

    setLoading(true)
    setError('')
    apiRequest(`/doctors?${params}`)
      .then((data) => setDoctors(data.doctors))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [serviceId, specialty])

  return (
    <section>
      <h1>Our doctors</h1>

      <div className="toolbar">
        <label>
          Service
          <select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            <option value="">All services</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
        </label>
        <label>
          Specialty
          <input
            placeholder="e.g. Dentistry"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
          />
        </label>
      </div>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading doctors...</p>}
      {!loading && !error && doctors.length === 0 && (
        <p className="muted">No doctors match these filters.</p>
      )}

      <div className="card-list">
        {doctors.map((doctor) => (
          <article key={doctor.id} className="card">
            <h2>{doctor.fullName}</h2>
            <p className="muted">{doctor.specialty}</p>
            {doctor.bio && <p>{doctor.bio}</p>}
            <p className="muted">
              Services: {doctor.services.map((service) => service.name).join(', ') || 'none'}
            </p>
            <Link to={`/doctors/${doctor.id}/book`}>See free times and book</Link>
          </article>
        ))}
      </div>
    </section>
  )
}

export default DoctorsPage
