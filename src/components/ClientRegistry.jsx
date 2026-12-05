import { useState, useEffect } from 'react'
import { getClients, addClient, updateClient, deleteClient, adjustClientMinutes, getClientRewards, getClientBonusMinutes, getClientBalance, formatCurrency, REWARD_EVERY_HOURS } from '../services/storage'
import ClientWallet from './ClientWallet'
import ClientHistory from './ClientHistory'
import '../styles/ClientRegistry.css'

const formatHours = (minutes) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`

const EMPTY_FORM = { name: '', phone: '' }

export default function ClientRegistry({ refreshKey }) {
  const [clients, setClients] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [adjustingId, setAdjustingId] = useState(null)
  const [adjust, setAdjust] = useState({ hours: '', minutes: '' })
  const [walletClientId, setWalletClientId] = useState(null)
  const [historyClient, setHistoryClient] = useState(null)

  useEffect(() => {
    setClients(getClients())
  }, [refreshKey])

  const loadClients = () => setClients(getClients())

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const name = form.name.trim()
    if (!name) {
      setError('El nombre es requerido')
      return
    }
    const duplicate = clients.some(c =>
      c.id !== editingId && c.name.trim().toLowerCase() === name.toLowerCase()
    )
    if (duplicate) {
      setError('Ya hay un cliente con ese nombre')
      return
    }

    if (editingId) {
      updateClient(editingId, { name, phone: form.phone.trim() })
    } else {
      addClient(form)
    }
    handleCancel()
    loadClients()
  }

  const handleEdit = (client) => {
    setEditingId(client.id)
    setForm({ name: client.name, phone: client.phone || '' })
    setError('')
  }

  const handleCancel = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError('')
  }

  const handleDelete = (client) => {
    if (confirm(`¿Eliminar a ${client.name}? Se perderán sus horas acumuladas.`)) {
      deleteClient(client.id)
      if (editingId === client.id) handleCancel()
      loadClients()
    }
  }

  const openAdjust = (client) => {
    setAdjustingId(adjustingId === client.id ? null : client.id)
    setAdjust({ hours: '', minutes: '' })
  }

  // sign = 1 para agregar, -1 para quitar
  const handleAdjust = (client, sign) => {
    const minutes = (parseInt(adjust.hours) || 0) * 60 + (parseInt(adjust.minutes) || 0)
    if (minutes <= 0) return
    const current = client.totalMinutes || 0
    const applied = sign > 0 ? minutes : Math.min(minutes, current)
    if (applied === 0) return
    const action = sign > 0 ? 'Agregar' : 'Quitar'
    if (!confirm(`¿${action} ${formatHours(applied)} a ${client.name}?
Quedará con ${formatHours(current + sign * applied)} acumuladas.`)) return
    adjustClientMinutes(client.id, sign * applied)
    setAdjustingId(null)
    loadClients()
  }

  const term = search.trim().toLowerCase()
  const filtered = term
    ? clients.filter(c => c.name.toLowerCase().includes(term) || (c.phone || '').includes(term))
    : clients

  return (
    <div className="client-registry">
      <div className="section-header">
        <h2>🧾 Registros Clientes</h2>
      </div>
      <p className="reorder-hint">
        Cada {REWARD_EVERY_HOURS} horas pagadas, el cliente gana 1 hora gratis 🎁. Se usa al iniciar el tiempo en una máquina.
      </p>

      <form className="client-form" onSubmit={handleSubmit}>
        <h3>{editingId ? '✏️ Editar Cliente' : '➕ Registrar Cliente'}</h3>
        <div className="client-form-row">
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nombre o apodo del cliente"
          />
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Teléfono (opcional)"
          />
          {editingId && (
            <button type="button" className="btn-cancel" onClick={handleCancel}>
              Cancelar
            </button>
          )}
          <button type="submit" className="btn-success">
            {editingId ? 'Guardar' : 'Registrar'}
          </button>
        </div>
        {error && <div className="error-message">⚠️ {error}</div>}
      </form>

      <input
        type="search"
        className="client-search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={`🔍 Buscar entre ${clients.length} clientes...`}
      />

      <div className="clients-grid">
        {filtered.map(client => {
          const rewards = getClientRewards(client)
          const bonus = getClientBonusMinutes(client)
          return (
            <div key={client.id} className={`client-card ${rewards.available > 0 || bonus > 0 ? 'has-reward' : ''}`}>
              <div className="client-card-header">
                <div>
                  <h3>{client.name}</h3>
                  {client.phone && <p className="client-phone">📞 {client.phone}</p>}
                </div>
                {rewards.available > 0 && (
                  <span className="reward-badge">🎁 {rewards.available} h gratis</span>
                )}
                {bonus > 0 && (
                  <span className="reward-badge bonus-badge">🎡 {formatHours(bonus)}</span>
                )}
              </div>

              <div className="client-stats">
                <div>
                  <span className="client-stat-label">Horas acumuladas</span>
                  <span className="client-stat-value">{formatHours(client.totalMinutes || 0)}</span>
                </div>
                <div>
                  <span className="client-stat-label">Premios usados</span>
                  <span className="client-stat-value">{rewards.used} / {rewards.earned}</span>
                </div>
                <div>
                  <span className="client-stat-label">Saldo</span>
                  <span className="client-stat-value">{formatCurrency(getClientBalance(client))}</span>
                </div>
              </div>

              <div className="reward-progress">
                <div className="reward-progress-bar" style={{ width: `${rewards.progress * 100}%` }} />
              </div>
              <p className="reward-progress-text">
                Faltan {formatHours(rewards.minutesToNext)} para la siguiente hora gratis
              </p>

              {adjustingId === client.id && (
                <div className="hours-adjust">
                  <p className="hours-adjust-title">⏱️ Ajustar horas acumuladas</p>
                  <div className="hours-adjust-inputs">
                    <label>
                      <input
                        type="number"
                        min="0"
                        value={adjust.hours}
                        onChange={(e) => setAdjust({ ...adjust, hours: e.target.value })}
                        placeholder="0"
                        autoFocus
                      />
                      horas
                    </label>
                    <label>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={adjust.minutes}
                        onChange={(e) => setAdjust({ ...adjust, minutes: e.target.value })}
                        placeholder="0"
                      />
                      min
                    </label>
                  </div>
                  <div className="hours-adjust-buttons">
                    <button className="btn-danger" onClick={() => handleAdjust(client, -1)}>➖ Quitar</button>
                    <button className="btn-success" onClick={() => handleAdjust(client, 1)}>➕ Agregar</button>
                  </div>
                </div>
              )}

              <div className="client-actions">
                <button className="btn-edit" onClick={() => setHistoryClient(client)}>📋 Historial</button>
                <button className="btn-edit" onClick={() => setWalletClientId(client.id)}>💳 Saldo</button>
                <button className="btn-edit" onClick={() => openAdjust(client)}>⏱️ Horas</button>
                <button className="btn-edit" onClick={() => handleEdit(client)}>✏️ Editar</button>
                <button className="btn-danger" onClick={() => handleDelete(client)}>🗑️ Eliminar</button>
              </div>
            </div>
          )
        })}
      </div>

      {walletClientId && (
        <ClientWallet
          initialClientId={walletClientId}
          refreshKey={refreshKey}
          onClose={() => { setWalletClientId(null); loadClients() }}
        />
      )}

      {historyClient && (
        <ClientHistory client={historyClient} onClose={() => setHistoryClient(null)} />
      )}

      {filtered.length === 0 && (
        <div className="empty-state">
          <p>{clients.length === 0 ? 'Aún no hay clientes registrados' : 'Ningún cliente coincide con la búsqueda'}</p>
        </div>
      )}
    </div>
  )
}
