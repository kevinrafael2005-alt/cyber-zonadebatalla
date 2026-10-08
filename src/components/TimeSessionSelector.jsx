import { useState } from 'react'
import { calculateCost, formatCurrency } from '../services/storage'
import '../styles/TimeSessionSelector.css'

const PRESET_TIMES = [
  { label: '⏱️ Tiempo Libre', minutes: null }, // null = sin límite
  { label: '30 minutos', minutes: 30 },
  { label: '1 hora', minutes: 60 },
  { label: '2 horas', minutes: 120 },
  { label: '3 horas', minutes: 180 },
  { label: '5 horas', minutes: 300 }
]

export default function TimeSessionSelector({ machine, machineType, onStart, onClose }) {
  const [selectedTime, setSelectedTime] = useState(60) // Por defecto 1 hora
  const [customTime, setCustomTime] = useState('')
  const [useCustom, setUseCustom] = useState(false)

  const getTimeMinutes = () => {
    return useCustom && customTime ? parseInt(customTime) : selectedTime
  }

  const isTimeLimited = getTimeMinutes() !== null
  const estimatedCost = isTimeLimited
    ? calculateCost(getTimeMinutes(), machineType?.hourlyRate || 0)
    : 0

  const handleStart = () => {
    const minutes = getTimeMinutes()
    if (minutes && minutes > 0) {
      onStart(minutes)
      onClose()
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content timer-selector" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>⏱️ Seleccionar Tiempo</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="machine-info">
            <h3>{machine.name}</h3>
            <p>{machineType?.name}</p>
            <p className="rate-info">Tarifa: {formatCurrency(machineType?.hourlyRate)}/hora</p>
          </div>

          <div className="time-options">
            <h3>Tiempos Predefinidos</h3>
            <div className="preset-grid">
              {PRESET_TIMES.map(preset => (
                <button
                  key={preset.minutes}
                  className={`preset-btn ${!useCustom && selectedTime === preset.minutes ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedTime(preset.minutes)
                    setUseCustom(false)
                    setCustomTime('')
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="custom-time">
            <h3>O Ingresa Tiempo Personalizado</h3>
            <div className="custom-input-group">
              <input
                type="number"
                min="1"
                max="1440"
                value={customTime}
                onChange={(e) => {
                  setCustomTime(e.target.value)
                  if (e.target.value) {
                    setUseCustom(true)
                  }
                }}
                placeholder="Minutos (ej: 45, 90, 120)"
              />
              <span className="unit">minutos</span>
            </div>
            {customTime && (
              <p className="time-preview">
                = {Math.floor(parseInt(customTime) / 60)}h {parseInt(customTime) % 60}m
              </p>
            )}
          </div>

          <div className="cost-section">
            {isTimeLimited ? (
              <>
                <div className="cost-display">
                  <label>Costo Estimado:</label>
                  <div className="cost-value">
                    {formatCurrency(estimatedCost)}
                  </div>
                </div>
                <p className="cost-details">
                  por {Math.floor(getTimeMinutes() / 60)}h {getTimeMinutes() % 60}m
                </p>
              </>
            ) : (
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
            )}
          </div>

          <div className="modal-actions">
            <button className="btn-cancel" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn-confirm" onClick={() => onStart(getTimeMinutes())}>
              ✅ Iniciar Sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
