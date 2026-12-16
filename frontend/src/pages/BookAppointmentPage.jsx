// Booking page for one doctor: choose a service, a date and a free time.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { apiRequest } from '../api/client'
import SlotPicker from '../components/SlotPicker'
import { addDaysText, todayText } from '../utils/dates'

function BookAppointmentPage() {
  const { id } = useParams()
  const doctorId = Number(id)
  const [doctor, setDoctor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  // There is no "get one doctor" endpoint, so we load the list and find ours.
  useEffect(() => {
    apiRequest('/doctors')
      .then((data) => {
        const found = data.doctors.find((d) => d.id === doctorId)
        if (!found) {
          setError('Doctor not found.')
          return
        }
        setDoctor(found)
        if (found.services.length > 0) {
          setServiceId(String(found.services[0].id))
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [doctorId])

  function changeDate(event) {
    setDate(event.target.value)
    setTime('')
  }

  if (loading) {
    return <p className="muted">Loading...</p>
  }
  if (!doctor) {
    return <p className="error">{error}</p>
  }

  return (
    <section>
      <p><Link to="/">&larr; All doctors</Link></p>
      <h1>Book with {doctor.fullName}</h1>
      <p className="muted">{doctor.specialty}</p>

      <div className="toolbar">
        <label>
          Service
          <select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {doctor.services.map((service) => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input
            type="date"
            value={date}
            min={todayText()}
            max={addDaysText(todayText(), 30)}
            onChange={changeDate}
          />
        </label>
      </div>

      <h2>Free times (UTC)</h2>
      <SlotPicker doctorId={doctorId} date={date} selectedTime={time} onSelect={setTime} />
    </section>
  )
}

export default BookAppointmentPage
