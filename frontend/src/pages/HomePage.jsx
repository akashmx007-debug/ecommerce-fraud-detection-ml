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
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import heroPhone from '../assets/checkpoint-phone.jpg'
import heroWide from '../assets/checkpoint-wide.jpg'

const WORKFLOW_CARDS = [
  {
    to: '/prediction',
    cta: 'Check an Order',
    title: 'Single Order Risk Check',
    description:
      'Evaluate individual transactions and identify potential fraud indicators with instant risk predictions.',
    icon: ShieldAlert,
  },
  {
    to: '/upload',
    cta: 'Upload & Scan CSV',
    title: 'Bulk CSV Fraud Scanner',
    description:
      'Upload transaction datasets, automatically detect suspicious orders and download detailed results.',
    icon: FileSpreadsheet,
  },
  {
    to: '/performance',
    cta: 'View Accuracy & Charts',
    title: 'Model Accuracy & Insights',
    description:
      'Compare machine learning classifiers using accuracy, precision, recall, ROC-AUC and confusion matrices.',
    icon: BarChart3,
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

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Check Order', to: '/prediction' },
  { label: 'Bulk Scanner', to: '/upload' },
  { label: 'Model Insights', to: '/performance' },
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

  return (
    <div>
      <header className="site-header">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <ShieldCheck size={21} aria-hidden="true" />
          </span>
          <span>
            FraudGuard ML
            <small>Order Protection</small>
          </span>
        </Link>

        {/* One menu for every width: a row on desktop, a panel under the header on small screens */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="site-nav"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="btn btn-icon site-menu-btn"
        >
          {mobileMenuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>

        <nav id="site-nav" aria-label="Main navigation" className={mobileMenuOpen ? 'site-nav is-open' : 'site-nav'}>
          {NAV_LINKS.map((item) => (
            <Link key={item.to} to={item.to} onClick={() => setMobileMenuOpen(false)}>
              {item.label}
            </Link>
          ))}
          {isAuthenticated ? (
            <>
              <span className="tag tag-safe">
                <CheckCircle2 size={14} aria-hidden="true" />
                {user?.username}
              </span>
              <button type="button" onClick={handleLogout} className="btn">
                <LogOut size={16} aria-hidden="true" />
                Sign Out
              </button>
            </>
          ) : (
            <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="btn">
              <Lock size={16} aria-hidden="true" />
              Sign In
            </Link>
          )}
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-text">
            <p className="hero-kicker">Easy Order Screening &amp; Bulk CSV Scanning</p>
            <h1>Stop Fraudulent Orders Before They Ship</h1>
            <p className="hero-lead">
              Screen single orders or whole CSV files with our ML ensemble—complete with plain-English risk drivers and
              downloadable reports.
            </p>
            <div className="hero-actions">
              <Link to={isAuthenticated ? '/prediction' : '/login'} className="btn btn-primary">
                Get Started
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to={isAuthenticated ? '/upload' : '/login'} className="btn">
                <FileSpreadsheet size={17} aria-hidden="true" />
                Scan CSV
              </Link>
              <Link to={isAuthenticated ? '/performance' : '/login'} className="btn">
                <Activity size={17} aria-hidden="true" />
                Explore Models
              </Link>
            </div>
          </div>
          <picture className="cover-picture">
            <source media="(max-width: 860px)" srcSet={heroPhone} />
            <img src={heroWide} alt="" fetchpriority="high" />
          </picture>
        </section>

        <section className="home-models" aria-labelledby="models-heading">
          <div>
            <p>Machine learning model performance</p>
            <h2 id="models-heading">Ready-to-Use Fraud Classifiers</h2>
          </div>
          {loadingModels ? (
            <div className="home-models-loading" role="status" aria-label="Loading model performance">
              <span className="skeleton" />
              <span className="skeleton" />
            </div>
          ) : models?.length ? (
            <table className="model-table">
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col">Accuracy</th>
                  <th scope="col">Precision</th>
                  <th scope="col">Recall</th>
                  <th scope="col">ROC-AUC</th>
                </tr>
              </thead>
              <tbody>
                {models.map((m) => {
                  const fraudClass = m.classes?.find((c) => c.label.startsWith('1'))
                  return (
                    <tr key={m.name}>
                      <td>{FRIENDLY_NAMES[m.name] || m.name}</td>
                      <td>{m.testAccuracy}%</td>
                      <td>{fraudClass ? fraudClass.precision.toFixed(2) : '—'}</td>
                      <td>{fraudClass ? fraudClass.recall.toFixed(2) : '—'}</td>
                      <td>{m.rocAuc !== undefined ? m.rocAuc.toFixed(3) : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <p>Model evaluation metrics are currently unavailable.</p>
          )}
        </section>

        <div className="home-tools">
          {WORKFLOW_CARDS.map(({ to, cta, title, description, icon: Icon }) => (
            <Link key={to} to={isAuthenticated ? to : '/login'}>
              <Icon size={26} aria-hidden="true" />
              <h2>{title}</h2>
              <p>{description}</p>
              <span>
                {isAuthenticated ? cta : 'Sign in to open'}
                <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>

        <section className="home-tech" aria-labelledby="tech-heading">
          <h2 id="tech-heading">Powered by machine learning</h2>
          <ul>
            {TECHNOLOGIES.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}
