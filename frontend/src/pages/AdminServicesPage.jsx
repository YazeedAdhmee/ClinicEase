// Admin page: list, create, edit, deactivate and delete services.
import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'

const EMPTY_FORM = { name: '', description: '', isActive: true }

function AdminServicesPage() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)
  // null = creating a new service; a number = editing that service
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setLoading(true)
    apiRequest('/admin/services')
      .then((data) => setServices(data.services))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [reloadCount])

  function updateField(event) {
    const { name, value, type, checked } = event.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  function startEdit(service) {
    setEditingId(service.id)
    setForm({ name: service.name, description: service.description || '', isActive: service.isActive })
    setFormError('')
    setMessage('')
  }

  function resetForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!form.name.trim()) {
      setFormError('Name is required.')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      if (editingId === null) {
        await apiRequest('/admin/services', {
          method: 'POST',
          body: { name: form.name, description: form.description },
        })
        setMessage('Service created.')
      } else {
        await apiRequest(`/admin/services/${editingId}`, { method: 'PUT', body: form })
        setMessage('Service updated.')
      }
      resetForm()
      setReloadCount(reloadCount + 1)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(service) {
    if (!window.confirm(`Delete "${service.name}"?`)) {
      return
    }
    setMessage('')
    setError('')
    try {
      await apiRequest(`/admin/services/${service.id}`, { method: 'DELETE' })
      setMessage('Service deleted.')
      setReloadCount(reloadCount + 1)
    } catch (err) {
      // 409 (BR-10): the service has appointments -> deactivate instead
      setError(err.message)
    }
  }

  return (
    <section>
      <h1>Manage services</h1>

      <form className="form card" onSubmit={handleSubmit} noValidate>
        <h2>{editingId === null ? 'Add a service' : 'Edit service'}</h2>
        <label>
          Name
          <input name="name" value={form.name} onChange={updateField} />
        </label>
        <label>
          Description
          <textarea name="description" rows="2" value={form.description} onChange={updateField} />
        </label>
        {editingId !== null && (
          <label className="checkbox">
            <input name="isActive" type="checkbox" checked={form.isActive} onChange={updateField} />
            Active (inactive services cannot be booked)
          </label>
        )}
        {formError && <p className="error">{formError}</p>}
        <div className="actions">
          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : editingId === null ? 'Add service' : 'Save changes'}
          </button>
          {editingId !== null && (
            <button type="button" className="button-secondary" onClick={resetForm}>Cancel edit</button>
          )}
        </div>
      </form>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading services...</p>}

      {!loading && (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {services.map((service) => (
              <tr key={service.id}>
                <td>{service.name}</td>
                <td>{service.description || '-'}</td>
                <td>
                  <span className={service.isActive ? 'badge badge-active' : 'badge'}>
                    {service.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <div className="actions">
                    <button type="button" className="button-secondary button-small" onClick={() => startEdit(service)}>
                      Edit
                    </button>
                    <button type="button" className="button-secondary button-small" onClick={() => handleDelete(service)}>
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

export default AdminServicesPage
