import { useState, useEffect } from 'react'
import Login from './components/Login'
import AdminDashboard from './components/AdminDashboard'
import CajeroPanel from './components/CajeroPanel'
import InvitadoPanel from './components/InvitadoPanel'
import PublicView from './components/PublicView'
import { initializeData } from './services/storage'
import { initializeSync } from './services/sync'
import './styles/App.css'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    initializeData()

    // Activar sincronización con Firebase
    setTimeout(() => {
      try {
        initializeSync()
        console.log('✅ Firebase activado - sincronización en la nube')
      } catch (error) {
        console.warn('⚠️ Firebase no disponible, usando localStorage local:', error)
      }
    }, 1000)

    const savedUser = localStorage.getItem('currentUser')
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }
    setLoading(false)
  }, [])

  const handleLogin = (userData) => {
    setUser(userData)
    localStorage.setItem('currentUser', JSON.stringify(userData))
  }

  const handleLogout = () => {
    setUser(null)
    localStorage.removeItem('currentUser')
  }

  if (loading) {
    return <div className="loading">Cargando...</div>
  }

  // Vista pública para celular - sin login requerido
  if (window.location.pathname === '/public') {
    return <PublicView />
  }

  if (!user) {
    return <Login onLogin={handleLogin} />
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🎮 Cyber ZonaDeBatlla</h1>
        <div className="user-info">
          <span>{user.name} ({user.username}) - {user.role === 'admin' ? '👑 Admin' : user.role === 'cajero' ? '💰 Cajero' : '👁️ Invitado'}</span>
          <button onClick={handleLogout} className="logout-btn">
            Salir
          </button>
        </div>
      </header>

      {user.role === 'admin' && <AdminDashboard onLogout={handleLogout} />}
      {user.role === 'cajero' && <CajeroPanel onLogout={handleLogout} />}
      {user.role === 'invitado' && <InvitadoPanel onLogout={handleLogout} />}
    </div>
  )
}
