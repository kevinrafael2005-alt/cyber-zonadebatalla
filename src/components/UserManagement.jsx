import { useState, useEffect } from 'react'
import { getUsers, addUser, deleteUser, updateUser } from '../services/storage'
import '../styles/UserManagement.css'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [showPasswords, setShowPasswords] = useState({})
  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    name: '',
    role: 'cajero'
  })
  const [editUser, setEditUser] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = () => {
    setUsers(getUsers())
  }

  const handleAddUser = (e) => {
    e.preventDefault()
    setError('')

    if (!newUser.username.trim() || !newUser.password.trim() || !newUser.name.trim()) {
      setError('Todos los campos son requeridos')
      return
    }

    if (users.some(u => u.username === newUser.username && u.id !== editingId)) {
      setError('Este usuario ya existe')
      return
    }

    if (editingId) {
      updateUser(editingId, newUser)
      setEditingId(null)
    } else {
      addUser(newUser)
    }

    setNewUser({ username: '', password: '', name: '', role: 'cajero' })
    loadUsers()
    setShowForm(false)
  }

  const handleEdit = (user) => {
    setEditingId(user.id)
    setEditUser(user)
    setNewUser({
      username: user.username,
      password: user.password,
      name: user.name,
      role: user.role
    })
    setShowForm(true)
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setNewUser({ username: '', password: '', name: '', role: 'cajero' })
    setError('')
  }

  const handleDeleteUser = (userId) => {
    if (confirm('¿Estás seguro de que quieres eliminar este usuario?')) {
      deleteUser(userId)
      loadUsers()
    }
  }

  const togglePassword = (userId) => {
    setShowPasswords(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }))
  }

  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin':
        return '👑 Admin'
      case 'cajero':
        return '💰 Cajero'
      case 'invitado':
        return '👁️ Invitado'
      default:
        return role
    }
  }

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin':
        return 'admin'
      case 'cajero':
        return 'cajero'
      case 'invitado':
        return 'invitado'
      default:
        return ''
    }
  }

  return (
    <div className="user-management">
      <div className="section-header">
        <h2>👥 Gestión de Usuarios</h2>
        {!showForm && (
          <button
            className="btn-primary"
            onClick={() => setShowForm(true)}
          >
            ✨ Nuevo Usuario
          </button>
        )}
      </div>

      {showForm && (
        <form className="user-form" onSubmit={handleAddUser}>
          <h3>{editingId ? '✏️ Editar Usuario' : '➕ Crear Nuevo Usuario'}</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Usuario:</label>
              <input
                type="text"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                placeholder="ej: juan, carlos"
              />
            </div>

            <div className="form-group">
              <label>Contraseña:</label>
              <input
                type="text"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="contraseña segura"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Nombre:</label>
              <input
                type="text"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                placeholder="Nombre completo"
              />
            </div>

            <div className="form-group">
              <label>Rol:</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              >
                <option value="admin">👑 Admin (Acceso Total)</option>
                <option value="cajero">💰 Cajero (Solo Cobrar)</option>
                <option value="invitado">👁️ Invitado (Solo Ver)</option>
              </select>
            </div>
          </div>

          {error && <div className="error-message">⚠️ {error}</div>}

          <div className="form-actions">
            <button type="button" className="btn-cancel" onClick={handleCancel}>
              Cancelar
            </button>
            <button type="submit" className="btn-success">
              {editingId ? 'Guardar Cambios' : 'Crear Usuario'}
            </button>
          </div>
        </form>
      )}

      <div className="users-grid">
        {users.map(user => (
          <div key={user.id} className={`user-card ${getRoleColor(user.role)}`}>
            <div className="user-header">
              <div className="user-avatar">{getRoleLabel(user.role)}</div>
              <div className="user-basic">
                <h3>@{user.username}</h3>
                <p>{user.name}</p>
              </div>
            </div>

            <div className="user-password">
              <label>Contraseña:</label>
              <div className="password-field">
                <input
                  type={showPasswords[user.id] ? 'text' : 'password'}
                  value={user.password}
                  readOnly
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => togglePassword(user.id)}
                  title={showPasswords[user.id] ? 'Ocultar' : 'Mostrar'}
                >
                  {showPasswords[user.id] ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            <div className="user-actions">
              <button
                className="btn-edit"
                onClick={() => handleEdit(user)}
              >
                ✏️ Editar
              </button>
              <button
                className="btn-delete"
                onClick={() => handleDeleteUser(user.id)}
                disabled={user.id === 1}
              >
                🗑️ Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>

      {users.length === 0 && !showForm && (
        <div className="empty-state">
          <p>No hay usuarios registrados</p>
        </div>
      )}
    </div>
  )
}
