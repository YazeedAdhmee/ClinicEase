import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { apiRequest } from '../api/client'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Returns an error message, or '' when the form is valid.
function validate(form) {
  if (!form.fullName.trim() || !form.email.trim() || !form.password) {
    return 'Full name, email and password are required.'
  }
  if (!EMAIL_PATTERN.test(form.email)) {
    return 'Please enter a valid email.'
  }
  if (form.password.length < 8) {
    return 'Password must be at least 8 characters.'
  }
  return ''
}

function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const message = validate(form)
    setError(message)
    if (message) {
      return
    }
    setSubmitting(true)
    try {
      await apiRequest('/auth/register', { method: 'POST', body: form })
      navigate('/login', { state: { registered: true } })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="narrow">
      <h1>Create an account</h1>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <label>
          Full name
          <input name="fullName" value={form.fullName} onChange={updateField} />
        </label>
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={updateField} />
        </label>
        <label>
          Phone (optional)
          <input name="phone" value={form.phone} onChange={updateField} />
        </label>
        <label>
          Password (at least 8 characters)
          <input name="password" type="password" value={form.password} onChange={updateField} />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Register'}
        </button>
      </form>
      <p className="muted">
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </section>
  )
}

export default RegisterPage
