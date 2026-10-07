import { useState } from 'react'
import { authenticateUser } from '../services/storage'
import '../styles/Login.css'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!username.trim() || !password.trim()) {
      setError('Por favor ingresa usuario y contraseña')
      return
    }

    const user = authenticateUser(username, password)
    if (!user) {
      setError('Usuario o contraseña incorrectos')
      setPassword('')
      return
    }

    onLogin(user)
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>🎮 Cyber ZonaDeBatlla</h1>
        <p className="subtitle">Sistema de Facturación</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Usuario:</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Tu usuario"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Contraseña:</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tu contraseña"
            />
          </div>

          {error && (
            <div className="error-message">
              ⚠️ {error}
            </div>
          )}

          <div className="login-info">
            <p>👤 Usuario: <strong>Cliente</strong></p>
            <p>🔐 Contraseña: <strong>Cliente123</strong></p>
          </div>

          <button type="submit" className="login-btn">
            Ingresar
          </button>
        </form>
      </div>
    </div>
  )
}
