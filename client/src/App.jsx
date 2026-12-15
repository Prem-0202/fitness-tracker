import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { TideScrollProvider } from './components/TideScroll'
import SignIn from './pages/SignIn'
import Register from './pages/Register'
import Reset from './pages/Reset'
import Dashboard from './pages/Dashboard'
import Nutrition from './pages/Nutrition'
import Fitness from './pages/Fitness'
import Hydration from './pages/Hydration'
import Profile from './pages/Profile'
import Reports from './pages/Reports'

function AnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/signin" element={<SignIn />} />
        <Route path="/register" element={<Register />} />
        <Route path="/reset" element={<Reset />} />

        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/nutrition" element={<Nutrition />} />
        <Route path="/fitness" element={<Fitness />} />
        <Route path="/hydration" element={<Hydration />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/reports" element={<Reports />} />

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <TideScrollProvider>
            <AnimatedRoutes />
          </TideScrollProvider>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
