import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#FFFBF2] text-[#3A2C1A]">
      <img
        src="/static/img/hero-containers.jpg?v=3"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-top opacity-90"
      />
      <div
        className="pointer-events-none fixed inset-0 bg-[#FFFBF2]/25"
        aria-hidden="true"
      />

      <header className="relative z-10 border-b border-[#EFE3C9] bg-[#FFFBF2]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-[#3A2C1A]">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D98A3D] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-base font-bold tracking-tight">FraudGuard ML</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] px-3 py-2 text-sm font-medium text-[#6E5A42] hover:bg-[#EFE3C9]/70 hover:text-[#3A2C1A] min-h-[42px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E4D3B2] bg-[#FFFBF2]/92 p-8 shadow-xl backdrop-blur-md">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#EBD2AE] bg-[#FBF0DE] text-[#D98A3D]">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#3A2C1A]">Analyst Sign In</h1>
            <p className="mt-1.5 text-sm text-[#6E5A42]">
              Sign in to scan CSV datasets and check order fraud risk.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#E5B8AF] bg-[#FAE3DF] px-4 py-3 text-sm text-[#943326]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C94A38]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate={false}>
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-[#3A2C1A] mb-1.5">
                Username <span className="text-[#C94A38]" aria-hidden="true">*</span>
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
                className="w-full min-h-[48px] rounded-xl border border-[#DFCCA8] bg-white px-3.5 py-2.5 text-[#3A2C1A] placeholder:text-[#9C876E] focus:border-[#D98A3D] focus:outline-none focus:ring-2 focus:ring-[#D98A3D]/25"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#3A2C1A] mb-1.5">
                Password <span className="text-[#C94A38]" aria-hidden="true">*</span>
              </label>
              <div className="relative">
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
                  className="w-full min-h-[48px] rounded-xl border border-[#DFCCA8] bg-white py-2.5 pr-12 pl-3.5 text-[#3A2C1A] placeholder:text-[#9C876E] focus:border-[#D98A3D] focus:outline-none focus:ring-2 focus:ring-[#D98A3D]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-1 my-1 flex w-10 items-center justify-center rounded-lg text-[#78634A] hover:bg-[#EFE3C9]/60 hover:text-[#3A2C1A]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full min-h-[48px] items-center justify-center rounded-xl bg-[#D98A3D] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#C2762B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-[#EFE3C9] bg-[#F8F1E1] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-[#6E5A42]">
                <p className="font-semibold text-[#3A2C1A]">Demo Credentials</p>
                <p className="mt-0.5">
                  Username: <code className="rounded bg-[#EFE3C9] px-1.5 py-0.5 font-mono text-[#3A2C1A]">admin</code> · Password:{' '}
                  <code className="rounded bg-[#EFE3C9] px-1.5 py-0.5 font-mono text-[#3A2C1A]">admin</code>
                </p>
              </div>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="shrink-0 rounded-lg border border-[#EBD2AE] bg-[#FFFBF2] px-3 py-2 text-xs font-semibold text-[#9A571A] hover:bg-[#EFE3C9]/60 min-h-[36px]"
              >
                Auto-fill
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
