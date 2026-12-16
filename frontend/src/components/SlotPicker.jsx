// Shows the free 30-minute slots of a doctor on a date and lets the user pick one.
// Used by the booking page and the reschedule form.
// Changing reloadKey loads the slots again (e.g. after a booking).
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'

function SlotPicker({ doctorId, date, selectedTime, onSelect, reloadKey }) {
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!date) {
      return
    }
    setLoading(true)
    setError('')
    apiRequest(`/doctors/${doctorId}/slots?date=${date}`)
      .then((data) => setSlots(data.slots))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [doctorId, date, reloadKey])

  if (!date) {
    return <p className="muted">Choose a date to see the free times.</p>
  }
  if (loading) {
    return <p className="muted">Loading free times...</p>
  }
  if (error) {
    return <p className="error">{error}</p>
  }
  if (slots.length === 0) {
    return <p className="muted">No free times on this date.</p>
  }

  return (
    <div className="slots">
      {slots.map((time) => (
        <button
          key={time}
          type="button"
          className={time === selectedTime ? 'slot selected' : 'slot'}
          onClick={() => onSelect(time)}
        >
          {time}
        </button>
      ))}
    </div>
  )
}

export default SlotPicker
