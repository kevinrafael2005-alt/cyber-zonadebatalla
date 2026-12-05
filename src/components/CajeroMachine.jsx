import { useState, useEffect } from 'react'
import TimeSessionSelector from './TimeSessionSelector'
import { pauseMachine, resumeMachine, addMachineExtra, addMachineTime, getExtrasTotal, getPrepaidAmount, getPaidAmount, getOwedAmount, markMachinePaid, getHalfHourRate, formatRemaining, formatCurrency } from '../services/storage'
import '../styles/CajeroMachine.css'

export default function CajeroMachine({ machine, type, time, cost, onStart, onStop, onCharge, onUpdate }) {
  const [showTimeSelector, setShowTimeSelector] = useState(false)
  const [showAddTime, setShowAddTime] = useState(false)
  const [timeExpired, setTimeExpired] = useState(false)
  const [hasPlayedSound, setHasPlayedSound] = useState(false)
  const [showExtraForm, setShowExtraForm] = useState(false)
  const [extraAmount, setExtraAmount] = useState('')
  const [extraConcept, setExtraConcept] = useState('')

  const extras = machine.extras || []
  const extrasTotal = getExtrasTotal(machine)
  const prepaid = getPrepaidAmount(machine, type)
  const paidAmount = getPaidAmount(machine)
  const owed = getOwedAmount(machine, type)

  const handleAddExtra = (e) => {
    e.preventDefault()
    const amount = Math.round(parseFloat(extraAmount) || 0)
    if (amount <= 0) return
    addMachineExtra(machine.id, amount, extraConcept.trim())
    setExtraAmount('')
    setExtraConcept('')
    setShowExtraForm(false)
    onUpdate && onUpdate()
  }

  useEffect(() => {
    // Limpiar alerta cuando la máquina se detiene
    if (!machine.active && timeExpired) {
      setTimeExpired(false)
      setHasPlayedSound(false)
      return
    }

    if (!machine.active || !machine.requestedMinutes) return

    const timeUsed = time.hours * 60 + time.minutes
    const timeRemaining = machine.requestedMinutes - timeUsed

    if (timeRemaining <= 0 && !timeExpired) {
      setTimeExpired(true)
      if (!hasPlayedSound) {
        playAlertSound()
        setHasPlayedSound(true)
      }
    } else if (timeRemaining > 0 && timeExpired) {
      setTimeExpired(false)
      setHasPlayedSound(false)
    }
  }, [time, machine.active, machine.requestedMinutes, timeExpired, hasPlayedSound])

  const playAlertSound = () => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      const osc = audioContext.createOscillator()
      const gain = audioContext.createGain()
      osc.connect(gain)
      gain.connect(audioContext.destination)
      osc.frequency.value = 800
      gain.gain.setValueAtTime(0.3, audioContext.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
      osc.start(audioContext.currentTime)
      osc.stop(audioContext.currentTime + 0.5)
    } catch (e) {
      console.warn('Audio no disponible')
    }
  }

  const getStatusColor = () => {
    if (!machine.active) return '#64748b'
    if (cost === 0) return '#3b82f6'
    if (cost < 5) return '#10b981'
    if (cost < 10) return '#f59e0b'
    return '#ef4444'
  }

  return (
    <div
      className={`cajero-machine ${machine.active ? 'active' : 'inactive'} ${timeExpired ? 'time-expired' : ''}`}
      style={{ borderLeftColor: timeExpired ? '#ef4444' : getStatusColor() }}
    >
      <div className="machine-top">
        <div className="machine-name-type">
          <h3>{machine.name}</h3>
          <span className="machine-type-badge">{type?.name}</span>
        </div>
        <div className="status-dot" style={{ backgroundColor: getStatusColor() }} />
      </div>

      <div className="machine-info">
        {machine.active && machine.clientName && (
          <div className="info-row machine-client">
            <span className="label">👤 Cliente:</span>
            <span className="value">{machine.clientName}{machine.freeMinutes > 0 ? ' 🎁' : ''}</span>
          </div>
        )}
        <div className="info-row">
          <span className="label">⏱️ Tiempo:</span>
          <span className="value">
            {time.hours.toString().padStart(2, '0')}h {time.minutes.toString().padStart(2, '0')}m
          </span>
        </div>

        {machine.requestedMinutes && (
          <div className="info-row" style={{ color: '#60a5fa', fontWeight: 'bold' }}>
            <span className="label">📋 Pidió:</span>
            <span className="value">
              {Math.floor(machine.requestedMinutes / 60)}h {(machine.requestedMinutes % 60)}m ({formatCurrency(prepaid)})
            </span>
          </div>
        )}

        {machine.active && prepaid > 0 && (
          <div className={`info-row payment-status ${owed > 0 ? 'owed' : 'paid'}`}>
            {owed > 0 ? (
              <>
                <span className="label">⚠️ Debe:</span>
                <span className="value">
                  {formatCurrency(owed)}
                  {paidAmount > 0 && ` (pagó ${formatCurrency(paidAmount)})`}
                  <button
                    className="btn-mark-paid"
                    onClick={() => {
                      markMachinePaid(machine.id, type)
                      onUpdate && onUpdate()
                    }}
                  >
                    Marcar pagado
                  </button>
                </span>
              </>
            ) : (
              <>
                <span className="label">✅ Pagado:</span>
                <span className="value">{formatCurrency(paidAmount)}</span>
              </>
            )}
          </div>
        )}

        {machine.active && machine.requestedMinutes && (
          <div className="info-row" style={{ color: timeExpired ? '#ef4444' : '#34d399', fontWeight: 'bold' }}>
            <span className="label">⏳ Restante:</span>
            <span className="value">
              {formatRemaining(machine.requestedMinutes - (time.hours * 60 + time.minutes))}
            </span>
          </div>
        )}

        {timeExpired && (
          <div className="time-expired-alert">
            ⏰ ¡TIEMPO VENCIDO!
          </div>
        )}

        <div className="info-row">
          <span className="label">Tarifa:</span>
          <span className="value">${type?.hourlyRate || 0}/h · ${getHalfHourRate(type)}/½h</span>
        </div>
        {extras.map((extra, i) => (
          <div key={i} className="info-row extra">
            <span className="label">➕ {extra.concept || 'Extra'}</span>
            <span className="value">{formatCurrency(extra.amount)}</span>
          </div>
        ))}
        <div className="info-row total">
          <span className="label">Total:</span>
          <span className="value">{formatCurrency(cost + extrasTotal)}</span>
        </div>
      </div>

      {showExtraForm && (
        <form className="extra-form" onSubmit={handleAddExtra}>
          <input
            type="number"
            step="1"
            min="1"
            value={extraAmount}
            onChange={(e) => setExtraAmount(e.target.value)}
            placeholder="$ Monto"
            autoFocus
          />
          <input
            type="text"
            value={extraConcept}
            onChange={(e) => setExtraConcept(e.target.value)}
            placeholder="Concepto (ej: refresco)"
          />
          <div className="extra-form-actions">
            <button type="button" className="btn-extra-cancel" onClick={() => setShowExtraForm(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn-extra-save">
              Agregar
            </button>
          </div>
        </form>
      )}

      <div className="machine-actions">
        {!machine.active ? (
          <button className="btn-start" onClick={() => setShowTimeSelector(true)}>
            ▶ Iniciar
          </button>
        ) : (
          <>
            {machine.paused ? (
              <button className="btn-resume" onClick={() => {
                resumeMachine(machine.id)
                onUpdate && onUpdate()
              }}>
                ▶ Reanudar
              </button>
            ) : (
              <button className="btn-pause" onClick={() => {
                pauseMachine(machine.id)
                onUpdate && onUpdate()
              }}>
                ⏸ Pausa
              </button>
            )}
            <button className="btn-stop" onClick={onStop}>
              ⏹ Detener
            </button>
          </>
        )}
        {machine.active && machine.requestedMinutes && (
          <button className="btn-extra" onClick={() => setShowAddTime(true)}>
            ⏱ +Tiempo
          </button>
        )}
        {machine.active && (
          <button className="btn-extra" onClick={() => setShowExtraForm(!showExtraForm)}>
            ➕ Extra
          </button>
        )}
        {machine.active && (
          <button className="btn-charge" onClick={onCharge}>
            💰 Cobrar
          </button>
        )}
      </div>

      {showTimeSelector && (
        <TimeSessionSelector
          machine={machine}
          machineType={type}
          onStart={(minutes, amount, client, paid) => {
            onStart(minutes, amount, client, paid)
            setShowTimeSelector(false)
          }}
          onClose={() => setShowTimeSelector(false)}
        />
      )}

      {showAddTime && (
        <TimeSessionSelector
          machine={machine}
          machineType={type}
          mode="add"
          onStart={(minutes, amount, client, paid) => {
            addMachineTime(machine.id, amount, type, paid)
            setShowAddTime(false)
            onUpdate && onUpdate()
          }}
          onClose={() => setShowAddTime(false)}
        />
      )}
    </div>
  )
}
