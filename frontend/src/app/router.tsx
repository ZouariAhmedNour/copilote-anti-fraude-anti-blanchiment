import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from '@/features/auth/pages/LoginPage'
import ProtectedRoute from '@/components/layout/ProtectedRoute'
import { useAuth } from '@/features/auth/context/AuthContext'

function DashboardPlaceholder() {
  const { logout } = useAuth()
  return (
    <div className="min-h-screen bg-[#0B1220] flex items-center justify-center">
      <div className="text-center">
        <p className="text-[#E8ECF3] mb-4">Connecté avec succès.</p>
        <button onClick={logout} className="text-sm text-[#2DD4BF] underline">
          Se déconnecter
        </button>
      </div>
    </div>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPlaceholder />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}