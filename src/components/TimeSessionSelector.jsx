import { useState } from 'react'
import { calculateCost, minutesForAmount, getHalfHourRate, formatCurrency, getClients, addClient, getClientRewards, getClientBonusMinutes, REWARD_MINUTES } from '../services/storage'
import '../styles/TimeSessionSelector.css'
import '../styles/ClientRegistry.css'

const FREE = 'libre'

const formatMinutes = (minutes) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`

// Se captura dinero y se convierte a tiempo. mode="add" es para sumar tiempo a una sesión
export default function TimeSessionSelector({ machine, machineType, mode = 'start', onStart, onClose }) {
  const isAdding = mode === 'add'
  const hourly = machineType?.hourlyRate || 0
  const presets = [
    ...(isAdding ? [] : [{ label: '⏱️ Tiempo Libre', amount: FREE }]),
    { label: '30 minutos', amount: getHalfHourRate(machineType) },
    { label: '1 hora', amount: hourly },
    { label: '2 horas', amount: calculateCost(120, machineType) },
    { label: '3 horas', amount: calculateCost(180, machineType) },
    ...(isAdding ? [] : [{ label: '5 horas', amount: calculateCost(300, machineType) }])
  ]

  const [selectedAmount, setSelectedAmount] = useState(hourly)
  const [customAmount, setCustomAmount] = useState('')
  const [useCustom, setUseCustom] = useState(false)
  const [clients, setClients] = useState(() => (isAdding ? [] : getClients()))
  const [clientId, setClientId] = useState('')
  const [newClientName, setNewClientName] = useState(null)
  const [newClientError, setNewClientError] = useState('')
  // Si el cliente ya pagó el tiempo o se queda debiendo hasta que se le cobre
  const [paid, setPaid] = useState(false)

  const amount = useCustom && customAmount ? Math.round(parseFloat(customAmount) || 0) : selectedAmount
  const isFree = amount === FREE
  const minutes = isFree ? null : minutesForAmount(amount, machineType)

  const client = clients.find(c => c.id === clientId)
  const rewards = client ? getClientRewards(client) : null
  const bonusMinutes = getClientBonusMinutes(client)
  const clientInfo = client ? { clientId: client.id, clientName: client.name } : {}

  // Para iniciar es obligatorio elegir un cliente, así nunca se pierden sus horas
  const needsClient = !isAdding && !client

  // Registro rápido para el cajero, que no tiene la pestaña de clientes
  const handleQuickAdd = () => {
    const name = (newClientName || '').trim()
    if (!name) return
    if (clients.some(c => c.name.trim().toLowerCase() === name.toLowerCase())) {
      setNewClientError('Ya hay un cliente con ese nombre, búscalo en la lista')
      return
    }
    const created = addClient({ name })
    setClients(getClients())
    setClientId(created.id)
    setNewClientName(null)
    setNewClientError('')
  }

  const handleStart = () => {
    if (needsClient) return
    if (isFree) {
      onStart(null, null, clientInfo)
    } else if (minutes > 0) {
      onStart(minutes, amount, clientInfo, paid)
    }
  }

  // La hora de premio se inicia como tiempo pedido de 60 min a $0
  const handleUseReward = () => {
    onStart(REWARD_MINUTES, 0, { ...clientInfo, freeMinutes: REWARD_MINUTES, freeSource: 'horas', redeemReward: true })
  }

  // El tiempo ganado en la ruleta: el cliente escoge cuánto usar y el resto le queda guardado
  const [bonusPickerOpen, setBonusPickerOpen] = useState(false)
  const [bonusToUse, setBonusToUse] = useState('')
  const bonusOptions = [15, 30, 45, 60, 90, 120].filter(m => m < bonusMinutes)
  const bonusValue = Math.min(Math.round(parseFloat(bonusToUse) || 0), bonusMinutes)
  const bonusLeft = bonusMinutes - bonusValue

  const openBonusPicker = () => {
    setBonusToUse(String(bonusMinutes))
    setBonusPickerOpen(true)
  }

  const handleUseBonus = () => {
    if (bonusValue <= 0) return
    onStart(bonusValue, 0, { ...clientInfo, freeMinutes: bonusValue, freeSource: 'ruleta', redeemBonus: bonusValue })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content timer-selector" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isAdding ? '➕ Agregar Tiempo' : '⏱️ Seleccionar Tiempo'}</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="machine-info">
            <h3>{machine.name}</h3>
            <p>{machineType?.name}</p>
            <p className="rate-info">
              Hora: {formatCurrency(hourly)} · Media hora: {formatCurrency(getHalfHourRate(machineType))}
            </p>
          </div>

          {!isAdding && (
            <div className="client-picker">
              <h3>👤 Cliente</h3>
              <select value={clientId} onChange={(e) => { setClientId(e.target.value); setBonusPickerOpen(false) }}>
                <option value="">— Selecciona un cliente —</option>
                {clients.map(c => {
                  const r = getClientRewards(c)
                  const bonus = getClientBonusMinutes(c)
                  return (
                    <option key={c.id} value={c.id}>
                      {c.name}{r.available > 0 ? ` 🎁 (${r.available} h gratis)` : ''}{bonus > 0 ? ` 🎡 (${formatMinutes(bonus)})` : ''}
                    </option>
                  )
                })}
              </select>
              {newClientName === null ? (
                <button type="button" className="btn-link" onClick={() => setNewClientName('')}>
                  ➕ Registrar cliente nuevo
                </button>
              ) : (
                <>
                  <div className="client-quick-add">
                    <input
                      type="text"
                      value={newClientName}
                      onChange={(e) => { setNewClientName(e.target.value); setNewClientError('') }}
                      onKeyDown={(e) => e.key === 'Enter' && handleQuickAdd()}
                      placeholder="Nombre o apodo del cliente"
                      autoFocus
                    />
                    <button type="button" className="btn-cancel" onClick={() => { setNewClientName(null); setNewClientError('') }}>✕</button>
                    <button type="button" className="btn-success" onClick={handleQuickAdd} disabled={!newClientName.trim()}>Registrar</button>
                  </div>
                  {newClientError && <p className="client-required">⚠️ {newClientError}</p>}
                </>
              )}
              {needsClient && (
                <p className="client-required">⚠️ Selecciona un cliente para poder iniciar el tiempo</p>
              )}
              {client && (
                <p className="client-picker-info">
                  Lleva {Math.floor((client.totalMinutes || 0) / 60)}h {(client.totalMinutes || 0) % 60}m acumuladas
                  {rewards.available === 0 && ` · le faltan ${Math.floor(rewards.minutesToNext / 60)}h ${rewards.minutesToNext % 60}m para su hora gratis`}
                </p>
              )}
              {rewards?.available > 0 && (
                <button type="button" className="btn-reward" onClick={handleUseReward}>
                  🎁 Usar 1 hora gratis ({rewards.available} disponible{rewards.available > 1 ? 's' : ''})
                </button>
              )}
              {bonusMinutes > 0 && !bonusPickerOpen && (
                <button type="button" className="btn-reward btn-bonus" onClick={openBonusPicker}>
                  🎡 Usar tiempo de la ruleta (tiene {formatMinutes(bonusMinutes)})
                </button>
              )}
              {bonusMinutes > 0 && bonusPickerOpen && (
                <div className="bonus-picker">
                  <p className="bonus-picker-title">🎡 ¿Cuánto tiempo quiere usar? (tiene {formatMinutes(bonusMinutes)})</p>
                  <div className="bonus-chips">
                    {bonusOptions.map(m => (
                      <button
                        key={m}
                        type="button"
                        className={`bonus-chip ${bonusValue === m ? 'active' : ''}`}
                        onClick={() => setBonusToUse(String(m))}
                      >
                        {m < 60 ? `${m} min` : formatMinutes(m)}
                      </button>
                    ))}
                    <button
                      type="button"
                      className={`bonus-chip ${bonusValue === bonusMinutes ? 'active' : ''}`}
                      onClick={() => setBonusToUse(String(bonusMinutes))}
                    >
                      Todo ({formatMinutes(bonusMinutes)})
                    </button>
                  </div>
                  <div className="custom-input-group">
                    <input
                      type="number"
                      min="1"
                      max={bonusMinutes}
                      step="1"
                      value={bonusToUse}
                      onChange={(e) => setBonusToUse(e.target.value)}
                      placeholder="Minutos"
                    />
                    <span className="unit">minutos</span>
                  </div>
                  <p className="bonus-picker-info">
                    {bonusValue > 0
                      ? <>Usa <strong>{formatMinutes(bonusValue)}</strong> · le quedan guardados <strong>{formatMinutes(bonusLeft)}</strong></>
                      : 'Escribe cuántos minutos quiere usar'}
                    {parseFloat(bonusToUse) > bonusMinutes && ` (máximo ${formatMinutes(bonusMinutes)})`}
                  </p>
                  <div className="bonus-picker-actions">
                    <button type="button" className="btn-cancel" onClick={() => setBonusPickerOpen(false)}>
                      Cancelar
                    </button>
                    <button type="button" className="btn-confirm" onClick={handleUseBonus} disabled={bonusValue <= 0}>
                      ✅ Iniciar con {bonusValue > 0 ? formatMinutes(bonusValue) : '...'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="time-options">
            <h3>Tiempos Predefinidos</h3>
            <div className="preset-grid">
              {presets.map(preset => (
                <button
                  key={preset.label}
                  className={`preset-btn ${!useCustom && selectedAmount === preset.amount ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedAmount(preset.amount)
                    setUseCustom(false)
                    setCustomAmount('')
                  }}
                >
                  {preset.label}
                  {preset.amount !== FREE && <span className="preset-price">{formatCurrency(preset.amount)}</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="custom-time">
            <h3>O Ingresa el Dinero que te Dieron</h3>
            <div className="custom-input-group">
              <span className="unit">$</span>
              <input
                type="number"
                min="1"
                step="1"
                value={customAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value)
                  setUseCustom(!!e.target.value)
                }}
                placeholder="Pesos (ej: 17, 25, 50)"
              />
              <span className="unit">pesos</span>
            </div>
            {useCustom && minutes > 0 && (
              <p className="time-preview">
                = {formatMinutes(minutes)}
              </p>
            )}
          </div>

          <div className="cost-section">
            {isFree ? (
              <>
                <div className="cost-display">
                  <label>Modalidad:</label>
                  <div className="cost-value" style={{ fontSize: '1.5rem' }}>
                    ⏱️ Tiempo Libre
                  </div>
                </div>
                <p className="cost-details">
                  Se cobra según el tiempo real utilizado
                </p>
              </>
            ) : (
              <>
                <div className="cost-display">
                  <label>{isAdding ? 'Tiempo a Agregar:' : 'Tiempo:'}</label>
                  <div className="cost-value">
                    {formatMinutes(minutes)}
                  </div>
                </div>
                <p className="cost-details">
                  por {formatCurrency(amount || 0)}
                  {isAdding && machine.requestedMinutes && ` · quedará en ${formatMinutes(machine.requestedMinutes + minutes)}`}
                </p>
              </>
            )}
          </div>

          {!isFree && minutes > 0 && (
            <div className="paid-choice">
              <p className="paid-choice-title">¿Ya pagó los {formatCurrency(amount)}?</p>
              <div className="paid-choice-buttons" role="radiogroup">
                <button
                  type="button"
                  role="radio"
                  aria-checked={paid}
                  className={`paid-option paid-yes ${paid ? 'selected' : ''}`}
                  onClick={() => setPaid(true)}
                >
                  💵 Ya pagó
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!paid}
                  className={`paid-option paid-no ${!paid ? 'selected' : ''}`}
                  onClick={() => setPaid(false)}
                >
                  ⏳ Debe
                </button>
              </div>
            </div>
          )}

          <div className="modal-actions">
            <button className="btn-cancel" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn-confirm" onClick={handleStart} disabled={needsClient || (!isFree && !(minutes > 0))}>
              {isAdding ? '✅ Agregar Tiempo' : '✅ Iniciar Sesión'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
