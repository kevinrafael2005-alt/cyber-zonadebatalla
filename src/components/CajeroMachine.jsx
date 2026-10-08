import { useState, useEffect } from 'react'
import TimeSessionSelector from './TimeSessionSelector'
import { pauseMachine, resumeMachine } from '../services/storage'
import '../styles/CajeroMachine.css'

export default function CajeroMachine({ machine, type, time, cost, onStart, onStop, onCharge, onUpdate }) {
  const [showTimeSelector, setShowTimeSelector] = useState(false)
  const [timeExpired, setTimeExpired] = useState(false)
  const [hasPlayedSound, setHasPlayedSound] = useState(false)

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
              {Math.floor(machine.requestedMinutes / 60)}h {(machine.requestedMinutes % 60)}m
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
          <span className="value">{type?.hourlyRate ? '$' + type.hourlyRate : '$0'}/h</span>
        </div>
        <div className="info-row total">
          <span className="label">Total:</span>
          <span className="value">${cost.toFixed(2)}</span>
        </div>
      </div>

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
          onStart={(minutes) => {
            onStart(minutes)
            setShowTimeSelector(false)
          }}
          onClose={() => setShowTimeSelector(false)}
        />
      )}
    </div>
  )
}
