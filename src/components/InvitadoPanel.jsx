import { useState, useEffect } from 'react'
import { getMachines, getMachineTypes, calculateTime, calculateCost, formatCurrency, getExtrasTotal } from '../services/storage'
import '../styles/InvitadoPanel.css'

export default function InvitadoPanel() {
  const [machines, setMachines] = useState([])
  const [machineTypes, setMachineTypes] = useState([])

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 1000)
    return () => clearInterval(interval)
  }, [])

  const loadData = () => {
    setMachines(getMachines())
    setMachineTypes(getMachineTypes())
  }

  const getMachineType = (typeId) => {
    return machineTypes.find(t => t.id === typeId)
  }

  const activeMachines = machines.filter(m => m.active)

  return (
    <div className="invitado-panel">
      <div className="invitado-header">
        <h2>📊 Monitor de Máquinas</h2>
        <p className="invitado-subtitle">Vista de Invitado - Solo Lectura</p>
        <div className="active-count">
          {activeMachines.length} máquina{activeMachines.length !== 1 ? 's' : ''} en uso
        </div>
      </div>

      <div className="monitor-grid">
        {machines.map(machine => {
          const type = getMachineType(machine.type)
          const timeMinutes = machine.active ? calculateTime(machine.startTime) : 0
          const hours = Math.floor(timeMinutes / 60)
          const minutes = timeMinutes % 60
          const cost = machine.active ? calculateCost(timeMinutes, type) + getExtrasTotal(machine) : 0

          return (
            <div
              key={machine.id}
              className={`monitor-card ${machine.active ? 'active' : 'inactive'}`}
            >
              <div className="card-status">
                <span className="status-indicator">
                  {machine.active ? '🟢' : '⚪'}
                </span>
              </div>

              <div className="card-content">
                <h3>{machine.name}</h3>
                <p className="card-type">{type?.name}</p>

                {machine.active && (
                  <>
                    <div className="time-section">
                      <p className="time-label">⏱ Tiempo:</p>
                      <p className="time-value">
                        {hours.toString().padStart(2, '0')}:{minutes.toString().padStart(2, '0')}
                      </p>
                    </div>

                    <div className="cost-section">
                      <p className="cost-label">💰 Costo:</p>
                      <p className="cost-value">{formatCurrency(cost)}</p>
                    </div>
                  </>
                )}

                {!machine.active && (
                  <div className="empty-state">
                    <p>Disponible</p>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {activeMachines.length === 0 && (
        <div className="no-active">
          <p>No hay máquinas en uso en este momento</p>
        </div>
      )}
    </div>
  )
}
