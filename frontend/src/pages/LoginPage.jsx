import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import signInPhone from '../assets/checkpoint-phone.jpg'
import signInTall from '../assets/checkpoint-tall.jpg'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(username, password)
      navigate('/upload')
    } catch (err) {
      setError(err.message || 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemoCredentials = () => {
    setUsername('admin')
    setPassword('admin')
    setError('')
  }

  return (
    <div className="signin">
      <header className="signin-top">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <ShieldCheck size={21} aria-hidden="true" />
          </span>
          FraudGuard ML
        </Link>
        <Link to="/" className="btn">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Home
        </Link>
      </header>

      <main className="signin-main">
        <h1>Analyst Sign In</h1>
        <p>Sign in to scan CSV datasets and check order fraud risk.</p>

        {error && (
          <div role="alert" className="notice">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="signin-form" noValidate={false}>
          <div>
            <label htmlFor="username" className="field-label">
              Username <span className="field-required" aria-hidden="true">*</span>
            </label>
            <input
              id="username"
              name="username"
              type="text"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                if (error) setError('')
              }}
              placeholder="Enter username"
              className="input"
            />
          </div>

          <div>
            <label htmlFor="password" className="field-label">
              Password <span className="field-required" aria-hidden="true">*</span>
            </label>
            <div className="input-wrap">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                enterKeyHint="done"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Enter password"
                className="input"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="signin-demo">
          <div>
            <p>Demo Credentials</p>
            <small>
              Username: <code>admin</code> · Password: <code>admin</code>
            </small>
          </div>
          <button type="button" onClick={fillDemoCredentials} className="btn">
            Auto-fill
          </button>
        </div>
      </main>

      <picture className="cover-picture">
        <source media="(max-width: 860px)" srcSet={signInPhone} />
        <img src={signInTall} alt="" fetchpriority="high" />
      </picture>
    </div>
  )
}
