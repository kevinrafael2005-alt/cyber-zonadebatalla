import { useState, useEffect } from 'react'
import { getClients, getClientBalance, addClientBalance, formatCurrency } from '../services/storage'
import ClientHistory from './ClientHistory'
import '../styles/CajaRegistradora.css'
import '../styles/ClientWallet.css'

const QUICK_AMOUNTS = [20, 50, 100, 200]

// Recargar o devolver saldo prepagado. Con initialClientId se abre directo en ese cliente
export default function ClientWallet({ initialClientId = '', refreshKey, onClose }) {
  const [clients, setClients] = useState(getClients)
  const [clientId, setClientId] = useState(initialClientId)
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const [showHistory, setShowHistory] = useState(false)

  useEffect(() => {
    setClients(getClients())
  }, [refreshKey])

  const client = clients.find(c => c.id === clientId)
  const balance = getClientBalance(client)
  const value = Math.round(parseFloat(amount) || 0)

  const handleMove = (sign) => {
    if (!client || value <= 0) return
    if (sign < 0 && value > balance) {
      setMessage(`⚠️ Solo tiene ${formatCurrency(balance)} de saldo`)
      return
    }
    const action = sign > 0
      ? `¿Recargar ${formatCurrency(value)} a ${client.name}?\nRecibes ${formatCurrency(value)} en efectivo.`
      : `¿Devolver ${formatCurrency(value)} a ${client.name}?\nSale ${formatCurrency(value)} de la caja.`
    if (!confirm(action)) return
    const updated = addClientBalance(client.id, sign * value)
    setClients(getClients())
    setAmount('')
    setMessage(`✅ ${sign > 0 ? 'Recarga' : 'Devolución'} lista. Saldo de ${client.name}: ${formatCurrency(getClientBalance(updated))}`)
  }

  return (
    <>
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content wallet-modal" onClick={(e) => e.stopPropagation()}>
        <div className="caja-header">
          <h2>💳 Saldo de Clientes</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <label className="wallet-label" htmlFor="wallet-client">Cliente:</label>
        <select
          id="wallet-client"
          className="wallet-select"
          value={clientId}
          onChange={(e) => { setClientId(e.target.value); setMessage('') }}
        >
          <option value="">Selecciona un cliente...</option>
          {clients.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}{getClientBalance(c) > 0 ? ` (${formatCurrency(getClientBalance(c))})` : ''}
            </option>
          ))}
        </select>

        {client && (
          <>
            <div className="wallet-balance">
              <span>Saldo disponible</span>
              <strong>{formatCurrency(balance)}</strong>
            </div>

            <label className="wallet-label" htmlFor="wallet-amount">Cantidad:</label>
            <input
              id="wallet-amount"
              className="wallet-input"
              type="number"
              min="0"
              step="1"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setMessage('') }}
              placeholder="0"
              autoFocus
            />
            <div className="wallet-quick">
              {QUICK_AMOUNTS.map(q => (
                <button key={q} type="button" className="btn-edit" onClick={() => { setAmount(String(q)); setMessage('') }}>
                  {formatCurrency(q)}
                </button>
              ))}
            </div>

            <div className="wallet-actions">
              <button className="btn-danger" onClick={() => handleMove(-1)} disabled={value <= 0 || balance <= 0}>
                ↩️ Devolver
              </button>
              <button className="btn-success" onClick={() => handleMove(1)} disabled={value <= 0}>
                ➕ Recargar
              </button>
            </div>

            {message && <p className="wallet-message">{message}</p>}

            <button className="btn-edit wallet-history-btn" onClick={() => setShowHistory(true)}>
              📋 Ver historial de {client.name}
            </button>
          </>
        )}

        <p className="wallet-hint">
          La recarga entra a la caja como efectivo. Al cobrar, el saldo se descuenta primero y el resto se paga en efectivo.
        </p>
      </div>
    </div>

    {showHistory && client && (
      <ClientHistory client={client} onClose={() => setShowHistory(false)} />
    )}
    </>
  )
}
