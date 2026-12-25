import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  FileSpreadsheet,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  {
    to: '/prediction',
    label: 'Check Single Order',
    subtitle: 'Score 1 transaction & see drivers',
    icon: ShieldAlert,
  },
  {
    to: '/upload',
    label: 'Scan CSV Dataset',
    subtitle: 'Upload & score orders in bulk',
    icon: FileSpreadsheet,
  },
  {
    to: '/performance',
    label: 'Model Accuracy',
    subtitle: 'Precision, recall & matrices',
    icon: Activity,
  },
  {
    to: '/chart',
    label: 'Visual Charts',
    subtitle: 'Class balance & feature plots',
    icon: BarChart3,
  },
]

const GUIDE_STEPS = [
  {
    title: '1. Check a Single Order',
    text: 'Use a 1-click preset or enter order amount, account age, and address match to see an instant Safe or Fraudulent verdict, why the model scored it that way, and download a PDF report.',
  },
  {
    title: '2. Scan a CSV Dataset',
    text: 'Drop your own CSV or load a sample file to preview rows, run bulk fraud scanning across all orders, inspect individual flagged rows, and export the scored CSV.',
  },
  {
    title: '3. Review Accuracy & Charts',
    text: 'Compare StackingClassifier vs. XGBClassifier precision, recall, confusion matrices, and dataset plots.',
  },
]

function Sidebar({ user, onLogout, onClose }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <ShieldCheck size={21} aria-hidden="true" />
          </span>
          <span>
            FraudGuard ML
            <small>Order Safety Center</small>
          </span>
        </Link>
        {onClose && (
          <button type="button" autoFocus onClick={onClose} className="btn btn-icon" aria-label="Close navigation menu">
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Primary dashboard navigation">
        <NavLink to="/">
          <Home size={18} aria-hidden="true" />
          Home Overview
        </NavLink>
        <p>Fraud Tools</p>
        {NAV_ITEMS.map(({ to, label, subtitle, icon: Icon }) => (
          <NavLink key={to} to={to}>
            <Icon size={18} aria-hidden="true" />
            {label}
            <small>{subtitle}</small>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-user">
        <span className="sidebar-avatar" aria-hidden="true">
          {(user?.username || 'A').slice(0, 2)}
        </span>
        <div>
          <strong>{user?.username || 'admin'}</strong>
          <small>{user?.role || 'Risk Analyst'}</small>
        </div>
        <button type="button" onClick={onLogout} className="btn">
          <LogOut size={16} aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}

export default function DashboardLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const helpDialogRef = useRef(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  useEffect(() => {
    const dialog = helpDialogRef.current
    if (!dialog) return
    if (helpOpen && !dialog.open) dialog.showModal()
    else if (!helpOpen && dialog.open) dialog.close()
  }, [helpOpen])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} onLogout={handleLogout} />

      {/* Mobile drawer: a click outside the menu closes it */}
      {drawerOpen && (
        <div
          className="drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false)
          }}
        >
          <Sidebar user={user} onLogout={handleLogout} onClose={() => setDrawerOpen(false)} />
        </div>
      )}

      <div>
        <header className="app-bar">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn btn-icon app-menu-btn"
            aria-label="Open navigation menu"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          <span className="app-status">Models online &amp; ready</span>
          <button type="button" onClick={() => setHelpOpen(true)} className="btn app-help-btn">
            <HelpCircle size={16} aria-hidden="true" />
            <span>How it works</span>
          </button>
          <NavLink to="/prediction" className="btn app-check-link">
            <ShieldAlert size={16} aria-hidden="true" />
            Check Order
          </NavLink>
        </header>

        <main className="app-main">
          <div className="app-content">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Quick start help */}
      <dialog
        ref={helpDialogRef}
        onClose={() => setHelpOpen(false)}
        className="dialog"
        aria-labelledby="guide-heading"
      >
        <div className="dialog-head">
          <h2 id="guide-heading">Quick User Guide</h2>
          <button type="button" onClick={() => setHelpOpen(false)} aria-label="Close guide" className="btn btn-icon">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <ol className="guide-steps">
          {GUIDE_STEPS.map(({ title, text }) => (
            <li key={title}>
              <strong>{title}</strong>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => setHelpOpen(false)} className="btn btn-primary">
          Got it
        </button>
      </dialog>
    </div>
  )
}
