// Admin page: attendance report per doctor for a date range.
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'
import { todayText } from '../utils/dates'

// First day of the current month, "YYYY-MM-01".
function firstDayOfMonth() {
  return `${todayText().slice(0, 7)}-01`
}

function AdminReportPage() {
  const [from, setFrom] = useState(firstDayOfMonth())
  const [to, setTo] = useState(todayText())
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!from || !to) {
      setError('Please choose both dates.')
      return
    }
    if (to < from) {
      setError('"To" must not be before "From".')
      return
    }
    setLoading(true)
    setError('')
    apiRequest(`/admin/reports/attendance?from=${from}&to=${to}`)
      .then((data) => setRows(data.doctors))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [from, to])

  return (
    <section>
      <h1>Attendance report</h1>

      <div className="toolbar">
        <label>
          From
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          To
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>

      {error && <p className="error">{error}</p>}
      {loading && !error && <p className="muted">Loading report...</p>}

      {!loading && !error && (
        <table>
          <thead>
            <tr>
              <th>Doctor</th>
              <th>Specialty</th>
              <th>Total</th>
              <th>Booked</th>
              <th>Completed</th>
              <th>No-show</th>
              <th>Cancelled</th>
              <th>Attendance</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.doctorId}>
                <td>{row.doctorName}</td>
                <td>{row.specialty}</td>
                <td>{row.total}</td>
                <td>{row.booked}</td>
                <td>{row.completed}</td>
                <td>{row.noShow}</td>
                <td>{row.cancelled}</td>
                <td>{row.attendanceRate === null ? '-' : `${row.attendanceRate}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="muted">Attendance = completed / (completed + no-show).</p>
    </section>
  )
}

export default AdminReportPage
