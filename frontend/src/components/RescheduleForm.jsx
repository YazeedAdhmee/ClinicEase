// Form to move an appointment to a new free time with the same doctor.
import { useState } from 'react'
import { apiRequest } from '../api/client'
import SlotPicker from './SlotPicker'
import { addDaysText, toIsoDateTime, todayText } from '../utils/dates'

function RescheduleForm({ appointment, onDone, onClose }) {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSave() {
    if (!date || !time) {
      setError('Please choose a new date and time.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await apiRequest(`/appointments/${appointment.id}/reschedule`, {
        method: 'PATCH',
        body: { startTime: toIsoDateTime(date, time) },
      })
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="card">
      <h3>New time with {appointment.doctor.fullName}</h3>
      <div className="toolbar">
        <label>
          Date
          <input
            type="date"
            value={date}
            min={todayText()}
            max={addDaysText(todayText(), 30)}
            onChange={(e) => {
              setDate(e.target.value)
              setTime('')
            }}
          />
        </label>
      </div>
      <SlotPicker doctorId={appointment.doctor.id} date={date} selectedTime={time} onSelect={setTime} />
      {error && <p className="error">{error}</p>}
      <div className="actions">
        <button type="button" onClick={handleSave} disabled={saving || !time}>
          {saving ? 'Saving...' : 'Save new time'}
        </button>
        <button type="button" className="button-secondary" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}

export default RescheduleForm
