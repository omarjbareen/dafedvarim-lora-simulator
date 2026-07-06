import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import Navbar from './components/Navbar'
import { AuthProvider, useAuth } from './context/AuthContext'
import HomePage from './pages/HomePage'
import EmergencyPage from './pages/EmergencyPage'
import RegisterPage from './pages/RegisterPage'
import LoraPage from './pages/LoraPage'
import AdminLoginPage from './pages/AdminLoginPage'
import AdminDashboardPage from './pages/AdminDashboardPage.tsx'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="p-8 text-right">מתחבר...</div>
  if (!user) return <Navigate to="/admin/login" replace />
  return <>{children}</>
}

function AppShell() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/emergency" element={<EmergencyPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/lora" element={<LoraPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<ProtectedRoute><AdminDashboardPage /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  )
}
