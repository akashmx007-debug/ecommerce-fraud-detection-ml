import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import DashboardLayout from './components/DashboardLayout'

const HomePage = lazy(() => import('./pages/HomePage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const UploadPage = lazy(() => import('./pages/UploadPage'))
const PredictionPage = lazy(() => import('./pages/PredictionPage'))
const PerformancePage = lazy(() => import('./pages/PerformancePage'))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'))

function PageLoader({ label = 'Loading view...' }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm font-medium text-[#6E5A42]">
      {label}
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, checking } = useAuth()
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFFBF2] text-sm font-medium text-[#6E5A42]">
        Verifying session...
      </div>
    )
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/index" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/upload" element={<UploadPage />} />
              <Route path="/prediction" element={<PredictionPage />} />
              <Route path="/performance" element={<PerformancePage />} />
              <Route path="/chart" element={<AnalyticsPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}
