// Admin page: list, create, edit, deactivate and delete doctors.
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  specialty: '',
  bio: '',
  isActive: true,
  serviceIds: [],
}

function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState([])
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)
  // null = creating a new doctor; a number = editing that doctor
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setLoading(true)
    Promise.all([apiRequest('/admin/doctors'), apiRequest('/services')])
      .then(([doctorData, serviceData]) => {
        setDoctors(doctorData.doctors)
        setServices(serviceData.services)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [reloadCount])

  function updateField(event) {
    const { name, value, type, checked } = event.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  function toggleService(serviceId) {
    const selected = form.serviceIds.includes(serviceId)
      ? form.serviceIds.filter((id) => id !== serviceId)
      : [...form.serviceIds, serviceId]
    setForm({ ...form, serviceIds: selected })
  }

  function startEdit(doctor) {
    setEditingId(doctor.id)
    setForm({
      ...EMPTY_FORM,
      fullName: doctor.fullName,
      email: doctor.email,
      phone: doctor.phone || '',
      specialty: doctor.specialty,
      bio: doctor.bio || '',
      isActive: doctor.isActive,
      serviceIds: doctor.services.map((service) => service.id),
    })
    setFormError('')
    setMessage('')
  }

  function resetForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError('')
  }

  // Returns an error message, or '' when the form is valid.
  function validate() {
    if (!form.fullName.trim() || !form.specialty.trim()) {
      return 'Full name and specialty are required.'
    }
    if (editingId === null) {
      if (!form.email.trim()) return 'Email is required.'
      if (form.password.length < 8) return 'Password must be at least 8 characters.'
    }
    return ''
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const problem = validate()
    setFormError(problem)
    if (problem) {
      return
    }
    setSaving(true)
    try {
      if (editingId === null) {
        await apiRequest('/admin/doctors', { method: 'POST', body: form })
        setMessage('Doctor created.')
      } else {
        const { fullName, phone, specialty, bio, isActive, serviceIds } = form
        await apiRequest(`/admin/doctors/${editingId}`, {
          method: 'PUT',
          body: { fullName, phone, specialty, bio, isActive, serviceIds },
        })
        setMessage('Doctor updated.')
      }
      resetForm()
      setReloadCount(reloadCount + 1)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(doctor) {
    if (!window.confirm(`Delete ${doctor.fullName}?`)) {
      return
    }
    setMessage('')
    setError('')
    try {
      await apiRequest(`/admin/doctors/${doctor.id}`, { method: 'DELETE' })
      setMessage('Doctor deleted.')
      setReloadCount(reloadCount + 1)
    } catch (err) {
      // 409 (BR-10): the doctor has appointments -> deactivate instead
      setError(err.message)
    }
  }

  return (
    <section>
      <h1>Manage doctors</h1>

      <form className="form card" onSubmit={handleSubmit} noValidate>
        <h2>{editingId === null ? 'Add a doctor' : 'Edit doctor'}</h2>
        <label>
          Full name
          <input name="fullName" value={form.fullName} onChange={updateField} />
        </label>
        <label>
          Email {editingId !== null && '(cannot be changed)'}
          <input name="email" type="email" value={form.email} onChange={updateField} disabled={editingId !== null} />
        </label>
        {editingId === null && (
          <label>
            Password (at least 8 characters)
            <input name="password" type="password" value={form.password} onChange={updateField} />
          </label>
        )}
        <label>
          Phone
          <input name="phone" value={form.phone} onChange={updateField} />
        </label>
        <label>
          Specialty
          <input name="specialty" value={form.specialty} onChange={updateField} />
        </label>
        <label>
          Bio
          <textarea name="bio" rows="2" value={form.bio} onChange={updateField} />
        </label>
        <fieldset className="checkbox-group">
          <legend className="muted">Services</legend>
          {services.map((service) => (
            <label key={service.id} className="checkbox">
              <input
                type="checkbox"
                checked={form.serviceIds.includes(service.id)}
                onChange={() => toggleService(service.id)}
              />
              {service.name}
            </label>
          ))}
        </fieldset>
        {editingId !== null && (
          <label className="checkbox">
            <input name="isActive" type="checkbox" checked={form.isActive} onChange={updateField} />
            Active (inactive doctors cannot be booked)
          </label>
        )}
        {formError && <p className="error">{formError}</p>}
        <div className="actions">
          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : editingId === null ? 'Add doctor' : 'Save changes'}
          </button>
          {editingId !== null && (
            <button type="button" className="button-secondary" onClick={resetForm}>Cancel edit</button>
          )}
        </div>
      </form>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading doctors...</p>}

      {!loading && (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Specialty</th>
              <th>Services</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {doctors.map((doctor) => (
              <tr key={doctor.id}>
                <td>{doctor.fullName}</td>
                <td>{doctor.email}</td>
                <td>{doctor.specialty}</td>
                <td>{doctor.services.map((service) => service.name).join(', ') || '-'}</td>
                <td>
                  <span className={doctor.isActive ? 'badge badge-active' : 'badge'}>
                    {doctor.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <div className="actions">
                    <button type="button" className="button-secondary button-small" onClick={() => startEdit(doctor)}>
                      Edit
                    </button>
                    <button type="button" className="button-secondary button-small" onClick={() => handleDelete(doctor)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

export default AdminDoctorsPage
