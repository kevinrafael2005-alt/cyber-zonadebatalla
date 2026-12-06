import { useState, useEffect } from 'react'
import { subscribeToActiveMachines } from '../services/firebaseSync'
import { getMachineTypes, calculateTime, calculateCost, formatRemaining, getExtrasTotal, formatCurrency } from '../services/storage'
import '../styles/PublicView.css'

export default function PublicView() {
  const [activeMachines, setActiveMachines] = useState([])
  const [machineTypes, setMachineTypes] = useState([])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setMachineTypes(getMachineTypes())

    // Suscribirse a máquinas activas en tiempo real
    const unsubscribe = subscribeToActiveMachines((machines) => {
      setActiveMachines(machines)
    })

    // Timer para actualizar tiempos
    const interval = setInterval(() => {
      setTick(t => t + 1)
    }, 1000)

    return () => {
      unsubscribe()
      clearInterval(interval)
    }
  }, [])

  const getMachineType = (typeId) => {
    return machineTypes.find(t => t.id === typeId)
  }

  const getStatusColor = (cost) => {
    if (cost === 0) return '#3b82f6'
    if (cost < 5) return '#10b981'
    if (cost < 10) return '#f59e0b'
    return '#ef4444'
  }

  return (
    <div className="public-view">
      <div className="public-header">
        <h1>🎮 Máquinas Disponibles</h1>
        <div className="active-count">
          {activeMachines.length > 0 ? (
            <span className="count-badge">{activeMachines.length} activas</span>
          ) : (
            <span className="no-machines">Sin máquinas activas</span>
          )}
        </div>
      </div>

      {activeMachines.length === 0 ? (
        <div className="empty-state">
          <h2>No hay máquinas activas</h2>
          <p>Espera a que alguien comience a jugar...</p>
        </div>
      ) : (
        <div className="machines-grid">
          {activeMachines.map(machine => {
            const type = getMachineType(machine.type)
            const timeMinutes = calculateTime(machine.startTime)
            const hours = Math.floor(timeMinutes / 60)
            const minutes = timeMinutes % 60
            const cost = calculateCost(timeMinutes, type) + getExtrasTotal(machine)

            return (
              <div key={machine.id} className="public-machine">
                <div className="machine-header">
                  <h3>{machine.name}</h3>
                  <span className="type-badge">{type?.name}</span>
                </div>

                <div className="status-indicator" style={{ backgroundColor: getStatusColor(cost) }} />

                <div className="machine-details">
                  <div className="detail-row">
                    <span className="label">⏱️ Tiempo:</span>
                    <span className="value">
                      {hours.toString().padStart(2, '0')}h {minutes.toString().padStart(2, '0')}m
                    </span>
                  </div>

                  {machine.requestedMinutes && (
                    <div className="detail-row requested">
                      <span className="label">📋 Pidió:</span>
                      <span className="value">
                        {Math.floor(machine.requestedMinutes / 60)}h {(machine.requestedMinutes % 60)}m
                      </span>
                    </div>
                  )}

                  {machine.requestedMinutes && (
                    <div className={`detail-row remaining ${timeMinutes >= machine.requestedMinutes ? 'expired' : ''}`}>
                      <span className="label">⏳ Restante:</span>
                      <span className="value">{formatRemaining(machine.requestedMinutes - timeMinutes)}</span>
                    </div>
                  )}

                  {(machine.players || []).map((player, i) => {
                    const used = calculateTime(player.startTime)
                    return (
                      <div
                        key={player.playerId}
                        className={`detail-row remaining ${player.requestedMinutes && used >= player.requestedMinutes ? 'expired' : ''}`}
                      >
                        <span className="label">🎮 {player.clientName || `Jugador ${i + 2}`}:</span>
                        <span className="value">
                          {player.requestedMinutes
                            ? formatRemaining(player.requestedMinutes - used)
                            : `${String(Math.floor(used / 60)).padStart(2, '0')}h ${String(used % 60).padStart(2, '0')}m`}
                        </span>
                      </div>
                    )
                  })}

                  <div className="detail-row">
                    <span className="label">Tarifa:</span>
                    <span className="value">${type?.hourlyRate || 0}/h</span>
                  </div>

                  <div className="detail-row cost">
                    <span className="label">💰 Monto:</span>
                    <span className="value">{formatCurrency(cost)}</span>
                  </div>
                </div>

                {machine.paused && (
                  <div className="paused-badge">
                    ⏸️ EN PAUSA
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="auto-update-indicator">
        🔄 Actualizando en tiempo real
      </div>
    </div>
  )
}
