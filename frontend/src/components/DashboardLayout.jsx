import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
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

const PAGE_TITLES = {
  '/upload': 'Scan CSV Dataset',
  '/prediction': 'Check Single Order',
  '/performance': 'Model Accuracy',
  '/chart': 'Visual Charts',
  '/analytics': 'Visual Charts',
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

  const currentTitle = PAGE_TITLES[location.pathname] || 'Workspace'

  const SidebarContent = () => (
    <div className="flex h-full flex-col border-r border-[#EFE3C9] bg-[#FFFDF8]/95 text-[#3A2C1A] backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-[#EFE3C9] px-5 py-4">
        <NavLink
          to="/"
          className="flex items-center gap-2.5 text-[#3A2C1A] focus-visible:outline-2 focus-visible:outline-[#D98A3D] rounded-lg"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D98A3D] text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight">FraudGuard ML</span>
            <span className="block text-[11px] text-[#78634A]">Order Safety Center</span>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-2 text-[#78634A] hover:bg-[#EFE3C9]/70 hover:text-[#3A2C1A] lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Primary dashboard navigation" className="flex-1 space-y-1.5 px-3 py-4">
        <NavLink
          to="/"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px] ${
              isActive
                ? 'bg-[#FBF0DE] text-[#9A571A]'
                : 'text-[#6E5A42] hover:bg-[#F7EFE0] hover:text-[#3A2C1A]'
            }`
          }
        >
          <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Home Overview</span>
        </NavLink>

        <div className="pt-3 pb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#856F54]">
          Fraud Tools
        </div>

        {NAV_ITEMS.map(({ to, label, subtitle, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors min-h-[48px] ${
                isActive
                  ? 'bg-[#FBF0DE] text-[#3A2C1A] ring-1 ring-[#EBD2AE]'
                  : 'text-[#6E5A42] hover:bg-[#F7EFE0] hover:text-[#3A2C1A]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${isActive ? 'text-[#D98A3D]' : 'text-[#856F54]'}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-sm font-semibold leading-tight">{label}</span>
                  <span className={`block text-[11px] mt-0.5 ${isActive ? 'text-[#9A571A]' : 'text-[#856F54]'}`}>
                    {subtitle}
                  </span>
                </div>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[#EFE3C9] p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl border border-[#EFE3C9] bg-[#F8F1E1] px-3 py-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D98A3D] text-xs font-bold text-white uppercase">
            {(user?.username || 'A').slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#3A2C1A]">{user?.username || 'admin'}</p>
            <p className="truncate text-xs text-[#78634A]">{user?.role || 'Risk Analyst'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#EFE3C9] bg-[#FFFBF2] px-3 py-2.5 text-sm font-medium text-[#6E5A42] transition-colors hover:bg-[#FAE3DF] hover:border-[#E5B8AF] hover:text-[#943326] min-h-[44px]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#FFFBF2]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-[#3A2C1A]/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] shadow-2xl">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="relative flex min-w-0 flex-1 flex-col bg-[#FFFBF2]">
        <img
          src="/static/img/hero-containers.jpg?v=3"
          alt=""
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 h-full w-full object-cover object-top opacity-[0.22]"
        />
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#EFE3C9] bg-[#FFFBF2]/90 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EFE3C9] bg-white text-[#3A2C1A] hover:bg-[#F7EFE0] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <span className="text-sm font-semibold text-[#3A2C1A]">{currentTitle}</span>
              <div className="flex items-center gap-1.5 text-xs text-[#78634A]">
                <span className="inline-block h-2 w-2 rounded-full bg-[#D98A3D]" aria-hidden="true" />
                <span>Models online &amp; ready</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] px-3 py-2 text-xs font-medium text-[#6E5A42] hover:bg-[#F7EFE0] hover:text-[#3A2C1A] min-h-[38px]"
            >
              <HelpCircle className="h-4 w-4 text-[#D98A3D]" aria-hidden="true" />
              <span className="hidden sm:inline">How it works</span>
            </button>

            <NavLink
              to="/prediction"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#D98A3D] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#C2762B] min-h-[38px]"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Check Order</span>
            </NavLink>
          </div>
        </header>

        <main className="relative z-10 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Quick Start Help Dialog */}
      <dialog
        ref={helpDialogRef}
        onClose={() => setHelpOpen(false)}
        className="m-auto w-full max-w-lg rounded-2xl border border-[#EFE3C9] bg-[#FFFBF2] p-0 shadow-2xl backdrop:bg-[#3A2C1A]/45 backdrop:backdrop-blur-xs"
      >
        <div className="p-6">
          <div className="flex items-center justify-between border-b border-[#EFE3C9] pb-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#D98A3D]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#3A2C1A]">Quick User Guide</h2>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              aria-label="Close guide"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#EFE3C9] bg-white text-[#6E5A42] hover:bg-[#F7EFE0]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <ol className="mt-4 space-y-3 text-sm text-[#3A2C1A]">
            <li className="rounded-xl border border-[#EFE3C9] bg-[#F8F1E1] p-3.5">
              <p className="font-semibold text-[#3A2C1A]">1. Check a Single Order</p>
              <p className="mt-1 text-xs text-[#6E5A42]">
                Use a 1-click preset or enter order amount, account age, and address match to see an instant Safe or
                Fraudulent verdict, why the model scored it that way, and download a PDF report.
              </p>
            </li>
            <li className="rounded-xl border border-[#EFE3C9] bg-[#F8F1E1] p-3.5">
              <p className="font-semibold text-[#3A2C1A]">2. Scan a CSV Dataset</p>
              <p className="mt-1 text-xs text-[#6E5A42]">
                Drop your own CSV or load a sample file to preview rows, run bulk fraud scanning across all orders,
                inspect individual flagged rows, and export the scored CSV.
              </p>
            </li>
            <li className="rounded-xl border border-[#EFE3C9] bg-[#F8F1E1] p-3.5">
              <p className="font-semibold text-[#3A2C1A]">3. Review Accuracy &amp; Charts</p>
              <p className="mt-1 text-xs text-[#6E5A42]">
                Compare StackingClassifier vs. XGBClassifier precision, recall, confusion matrices, and dataset plots.
              </p>
            </li>
          </ol>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="rounded-xl bg-[#D98A3D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C2762B] min-h-[40px]"
            >
              Got it
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
