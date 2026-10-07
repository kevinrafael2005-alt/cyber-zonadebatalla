import { formatCurrency } from '../services/storage'
import '../styles/CajeroMachine.css'

export default function CajeroMachine({ machine, type, time, cost, onStart, onStop, onCharge }) {
  const getStatusColor = () => {
    if (!machine.active) return '#64748b'
    if (cost === 0) return '#3b82f6'
    if (cost < 5) return '#10b981'
    if (cost < 10) return '#f59e0b'
    return '#ef4444'
  }

  return (
    <div
      className={`cajero-machine ${machine.active ? 'active' : 'inactive'}`}
      style={{ borderLeftColor: getStatusColor() }}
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
          <span className="label">Tiempo:</span>
          <span className="value">
            {time.hours.toString().padStart(2, '0')}h {time.minutes.toString().padStart(2, '0')}m
          </span>
        </div>
        <div className="info-row">
          <span className="label">Tarifa:</span>
          <span className="value">{formatCurrency(type?.hourlyRate)}/h</span>
        </div>
        <div className="info-row total">
          <span className="label">Total:</span>
          <span className="value">{formatCurrency(cost)}</span>
        </div>
      </div>

      <div className="machine-actions">
        {!machine.active ? (
          <button className="btn-start" onClick={onStart}>
            ▶ Iniciar
          </button>
        ) : (
          <button className="btn-stop" onClick={onStop}>
            ⏹ Detener
          </button>
        )}
        {machine.active && (
          <button className="btn-charge" onClick={onCharge}>
            💰 Cobrar
          </button>
        )}
      </div>
    </div>
  )
}
