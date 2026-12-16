// Booking page for one doctor: choose a service, a date and a free time.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { apiRequest } from '../api/client'
import { useAuth } from '../context/AuthContext'
import SlotPicker from '../components/SlotPicker'
import { addDaysText, formatDateTime, toIsoDateTime, todayText } from '../utils/dates'

function BookAppointmentPage() {
  const { id } = useParams()
  const doctorId = Number(id)
  const { user } = useAuth()
  const [doctor, setDoctor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [booking, setBooking] = useState(false)
  const [bookError, setBookError] = useState('')
  const [booked, setBooked] = useState(null)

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
    setBooked(null)
  }

  async function handleBook() {
    if (!serviceId || !date || !time) {
      setBookError('Please choose a service, a date and a time.')
      return
    }
    setBooking(true)
    setBookError('')
    try {
      const data = await apiRequest('/appointments', {
        method: 'POST',
        body: { doctorId, serviceId: Number(serviceId), startTime: toIsoDateTime(date, time) },
      })
      setBooked(data.appointment)
      setTime('')
    } catch (err) {
      // e.g. 409 when someone else booked this slot a moment ago
      setBookError(err.message)
    } finally {
      setBooking(false)
    }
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
      <SlotPicker
        doctorId={doctorId}
        date={date}
        selectedTime={time}
        onSelect={setTime}
        reloadKey={booked ? booked.id : 0}
      />

      {booked && (
        <p className="success">
          Booked: {booked.service.name} on {formatDateTime(booked.startTime)}.{' '}
          <Link to="/my-appointments">See my appointments</Link>
        </p>
      )}
      {bookError && <p className="error">{bookError}</p>}

      {!user && (
        <p className="muted"><Link to="/login">Log in</Link> as a patient to book.</p>
      )}
      {user && user.role !== 'PATIENT' && (
        <p className="muted">Only patients can book appointments.</p>
      )}
      {user && user.role === 'PATIENT' && (
        <button type="button" onClick={handleBook} disabled={booking || !time}>
          {booking ? 'Booking...' : time ? `Book ${date} at ${time}` : 'Choose a time'}
        </button>
      )}
    </section>
  )
}

export default BookAppointmentPage
