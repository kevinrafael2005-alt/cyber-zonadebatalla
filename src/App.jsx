import { useState, useEffect } from 'react'
import Login from './components/Login'
import AdminDashboard from './components/AdminDashboard'
import CajeroPanel from './components/CajeroPanel'
import InvitadoPanel from './components/InvitadoPanel'
import { initializeData } from './services/storage'
import './styles/App.css'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    initializeData()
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
