import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  LogOut,
  Menu,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const WORKFLOW_CARDS = [
  {
    step: '01',
    to: '/prediction',
    cta: 'Check an Order',
    title: 'Single Order Risk Check',
    description:
      'Evaluate individual transactions and identify potential fraud indicators with instant risk predictions.',
    icon: ShieldAlert,
    accent: 'bg-[#FBF0DE] text-[#B86E24] border border-[#EBD2AE]',
  },
  {
    step: '02',
    to: '/upload',
    cta: 'Upload & Scan CSV',
    title: 'Bulk CSV Fraud Scanner',
    description:
      'Upload transaction datasets, automatically detect suspicious orders and download detailed results.',
    icon: FileSpreadsheet,
    accent: 'bg-[#EEF3DB] text-[#4C6B2C] border border-[#CEDBA8]',
  },
  {
    step: '03',
    to: '/performance',
    cta: 'View Accuracy & Charts',
    title: 'Model Accuracy & Insights',
    description:
      'Compare machine learning classifiers using accuracy, precision, recall, ROC-AUC and confusion matrices.',
    icon: BarChart3,
    accent: 'bg-[#F9ECC4] text-[#856212] border border-[#E5CF8B]',
  },
]

const FRIENDLY_NAMES = {
  StackingClassifier: 'Smart Ensemble (StackingClassifier)',
  XGBClassifier: 'Fast Boosted Tree (XGBClassifier)',
}

const TECHNOLOGIES = [
  'XGBoost',
  'Stacking Classifier',
  'Scikit-learn',
  'Pandas',
  'Flask',
  'React',
]

export default function HomePage() {
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()
  const [models, setModels] = useState(null)
  const [loadingModels, setLoadingModels] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    fetch('/api/performance')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setModels(data?.models || []))
      .catch(() => setModels([]))
      .finally(() => setLoadingModels(false))
  }, [])

  const handleLogout = async () => {
    setMobileMenuOpen(false)
    await logout()
    navigate('/login')
  }

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Check Order', to: '/prediction' },
    { label: 'Bulk Scanner', to: '/upload' },
    { label: 'Model Insights', to: '/performance' },
  ]

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#FFFBF2] text-[#3A2C1A]">
      {/* Shipping port & fraud shield backdrop integrated continuously */}
      <img
        src="/static/img/hero-containers.jpg?v=3"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-top"
      />
      <div
        className="pointer-events-none fixed inset-0 bg-gradient-to-r from-[#FFFBF2]/72 via-[#FFFBF2]/30 to-[#FFFBF2]/10"
        aria-hidden="true"
      />

      {/* Responsive Container Sand Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#EFE3C9]/70 bg-[#FFFBF2]/72 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-[#3A2C1A] shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D98A3D] text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight leading-tight">FraudGuard ML</span>
              <span className="hidden sm:block text-[11px] text-[#78634A]">Order Protection</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1.5">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#574530] transition-colors hover:bg-[#EFE3C9]/70 hover:text-[#3A2C1A]"
              >
                {item.label}
              </Link>
            ))}

            {isAuthenticated ? (
              <div className="ml-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4DFB4] bg-[#EEF3DC] px-3 py-1 text-xs font-medium text-[#3B5926]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4D7C3F]" aria-hidden="true" />
                  <span>{user?.username}</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] px-3 py-2 text-xs font-semibold text-[#574530] transition-colors hover:bg-[#FAE3DF] hover:border-[#E5B8AF] hover:text-[#9E3224] min-h-[40px]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="ml-2 inline-flex items-center gap-2 rounded-xl bg-[#D98A3D] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#C2762B] min-h-[40px]"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </Link>
            )}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] text-[#3A2C1A] hover:bg-[#F7EFE0] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#EFE3C9] bg-[#FFFBF2] px-4 py-3 space-y-1 md:hidden"
          >
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium text-[#3A2C1A] hover:bg-[#EFE3C9]/60"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-[#EFE3C9]">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5B8AF] bg-[#FAE3DF] px-4 py-2.5 text-sm font-semibold text-[#943326]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out ({user?.username})</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D98A3D] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="relative z-10 home-main">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="home-hero-grid">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E4D3B2]/75 bg-[#FFFBF2]/70 px-3.5 py-1.5 text-xs font-semibold text-[#8A4D16] backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-[#D98A3D]" aria-hidden="true" />
                <span>Easy Order Screening &amp; Bulk CSV Scanning</span>
              </div>
              <h1 className="home-hero-title font-extrabold tracking-tight text-[#3A2C1A]">
                Stop Fraudulent Orders Before They Ship
              </h1>
              <p className="home-hero-subtitle mt-4 max-w-xl text-[#3A2C1A] border border-[#EFE3C9]/70">
                Screen single orders or whole CSV files with our ML ensemble—complete with plain-English risk drivers
                and downloadable reports.
              </p>

              {/* Consistent CTA Buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={isAuthenticated ? '/prediction' : '/login'}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#D98A3D] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#C2762B]"
                >
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to={isAuthenticated ? '/upload' : '/login'}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#DFCCA8]/80 bg-[#FFFBF2]/68 px-5 py-2.5 text-sm font-semibold text-[#3A2C1A] backdrop-blur-md transition-colors hover:bg-[#FFFBF2]/88"
                >
                  <FileSpreadsheet className="h-4 w-4 text-[#D98A3D]" aria-hidden="true" />
                  <span>Scan CSV</span>
                </Link>
                <Link
                  to={isAuthenticated ? '/performance' : '/login'}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#E4D3B2]/75 bg-[#FFFBF2]/62 px-5 py-2.5 text-sm font-semibold text-[#4C3B27] backdrop-blur-md transition-colors hover:bg-[#FFFBF2]/85 hover:text-[#3A2C1A]"
                >
                  <Activity className="h-4 w-4 text-[#D98A3D]" aria-hidden="true" />
                  <span>Explore Models</span>
                </Link>
              </div>
            </div>

            {/* Machine Learning Model Performance Card (Subtle Glass) */}
            <div>
              <div className="home-perf-card border border-[#EFE3C9]/75 bg-[#FFFBF2]/62 shadow-sm backdrop-blur-md">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE3C9]/70 pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5A42]">
                      MACHINE LEARNING MODEL PERFORMANCE
                    </p>
                    <h2 className="mt-0.5 text-sm font-bold text-[#3A2C1A]">Ready-to-Use Fraud Classifiers</h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md bg-[#EEF3DC]/90 px-2 py-0.5 text-[11px] font-semibold text-[#355E2E] border border-[#C9DBAA]/80">
                      Safe
                    </span>
                    <span className="rounded-md bg-[#FAE3DF]/90 px-2 py-0.5 text-[11px] font-semibold text-[#943326] border border-[#E5B8AF]/80">
                      Fraud
                    </span>
                  </div>
                </div>

                <div className="home-perf-rows mt-4">
                  {loadingModels ? (
                    [1, 2].map((i) => (
                      <div key={i} className="home-perf-row h-24 animate-pulse rounded-xl border border-[#EFE3C9]/60 bg-[#FFFBF2]/45" />
                    ))
                  ) : models?.length ? (
                    models.map((m, idx) => {
                      const fraudClass = m.classes?.find((c) => c.label.startsWith('1'))
                      return (
                        <div key={m.name} className="home-perf-row rounded-xl border border-[#EFE3C9]/65 bg-[#FFFBF2]/48">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#3A2C1A] sm:text-sm">
                              {FRIENDLY_NAMES[m.name] || m.name}
                            </span>
                            <span
                              className={`shrink-0 tabular-nums text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                idx === 0
                                  ? 'bg-[#F7ECC5]/90 text-[#694F10] border border-[#E8D28B]/80'
                                  : 'bg-[#FDF1E3]/90 text-[#9A571A] border border-[#F0C699]/80'
                              }`}
                            >
                              {m.testAccuracy}%
                            </span>
                          </div>
                          <div className="home-perf-bar mt-2.5 w-full overflow-hidden rounded-full bg-[#EFE3C9]/80">
                            <div
                              className={`h-full rounded-full ${idx === 0 ? 'bg-[#E0B43E]' : 'bg-[#D98A3D]'}`}
                              style={{ width: `${m.testAccuracy}%` }}
                            />
                          </div>
                          <div className="home-perf-metrics flex flex-wrap items-center gap-x-3 gap-y-1 text-[#574530] tabular-nums">
                            <span>
                              Accuracy <strong className="text-[#3A2C1A]">{m.testAccuracy}%</strong>
                            </span>
                            <span>
                              Precision{' '}
                              <strong className="text-[#3A2C1A]">
                                {fraudClass ? fraudClass.precision.toFixed(2) : '—'}
                              </strong>
                            </span>
                            <span>
                              Recall{' '}
                              <strong className="text-[#3A2C1A]">
                                {fraudClass ? fraudClass.recall.toFixed(2) : '—'}
                              </strong>
                            </span>
                            <span>
                              ROC-AUC{' '}
                              <strong className="text-[#3A2C1A]">
                                {m.rocAuc !== undefined ? m.rocAuc.toFixed(3) : '—'}
                              </strong>
                            </span>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <p className="home-perf-row rounded-xl border border-[#EFE3C9]/65 bg-[#FFFBF2]/48 text-xs text-[#574530]">
                      Model evaluation metrics are currently unavailable.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Feature Cards (Spacious Warm-Cream Glass) */}
          <div className="home-steps-grid">
            {WORKFLOW_CARDS.map(({ step, to, cta, title, description, icon: Icon, accent }) => (
              <Link
                key={step}
                to={isAuthenticated ? to : '/login'}
                className="home-step-card group border border-[#EFE3C9]/75 bg-[#FFFBF2]/62 shadow-sm backdrop-blur-md transition-colors duration-150 hover:border-[#D98A3D]/65 hover:bg-[#FFFBF2]/78"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className={`home-step-icon flex items-center justify-center rounded-xl ${accent}`}>
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className="tabular-nums text-[11px] font-bold tracking-widest text-[#6E5A42]">
                      STEP {step}
                    </span>
                  </div>
                  <h3 className="home-step-title font-bold text-[#3A2C1A] group-hover:text-[#A95F1C]">{title}</h3>
                  <p className="home-step-desc text-[#4C3B27]">{description}</p>
                </div>

                <div className="home-step-link inline-flex items-center gap-1.5 text-[#B86E24] group-hover:text-[#8A4D16]">
                  <span>{isAuthenticated ? cta : 'Sign in to open'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>

          {/* Minimal Technology Section */}
          <section
            aria-labelledby="tech-heading"
            className="home-tech-strip border border-[#EFE3C9]/75 bg-[#FFFBF2]/58 shadow-2xs backdrop-blur-md"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2
                id="tech-heading"
                className="text-xs font-bold uppercase tracking-wider text-[#6E5A42] shrink-0"
              >
                POWERED BY MACHINE LEARNING
              </h2>
              <ul className="home-tech-pills">
                {TECHNOLOGIES.map((tech) => (
                  <li
                    key={tech}
                    className="home-tech-pill rounded-lg border border-[#EFE3C9]/75 bg-[#FFFBF2]/55 font-semibold text-[#3A2C1A]"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
