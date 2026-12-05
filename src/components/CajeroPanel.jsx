import { useState, useEffect } from 'react'
import { getMachines, getMachineTypes, startMachine, stopMachine, redeemClientReward, redeemClientBonus, calculateTime, calculateCost, addTransaction } from '../services/storage'
import { startRealtimeSync, stopRealtimeSync } from '../services/realtime'
import CajeroMachine from './CajeroMachine'
import CajaRegistradora from './CajaRegistradora'
import CashSummary from './CashSummary'
import Roulette from './Roulette'
import ClientWallet from './ClientWallet'
import '../styles/CajeroPanel.css'

export default function CajeroPanel() {
  const [machines, setMachines] = useState([])
  const [machineTypes, setMachineTypes] = useState([])
  const [selectedMachine, setSelectedMachine] = useState(null)
  const [showCaja, setShowCaja] = useState(false)
  const [tick, setTick] = useState(0) // Forzar re-render cada segundo
  const [showRoulette, setShowRoulette] = useState(false)
  const [showWallet, setShowWallet] = useState(false)
  const [syncTick, setSyncTick] = useState(0)

  useEffect(() => {
    loadData()

    // Iniciar sincronización en tiempo real
    startRealtimeSync(() => {
      loadData()
      setSyncTick(t => t + 1)
    })

    // Timer para actualizar tiempos cada segundo
    const interval = setInterval(() => {
      setTick(t => t + 1)
    }, 1000)

    return () => {
      clearInterval(interval)
      stopRealtimeSync()
    }
  }, [])

  const loadData = () => {
    setMachines(getMachines())
    setMachineTypes(getMachineTypes())
  }

  const handleStartMachine = (machineId, requestedMinutes, prepaidAmount, client = {}, paid = false) => {
    if (client.redeemReward) redeemClientReward(client.clientId)
    if (client.redeemBonus) redeemClientBonus(client.clientId, client.redeemBonus)
    startMachine(machineId, requestedMinutes, prepaidAmount, client, paid)
    loadData()
  }

  const handleStopMachine = (machineId) => {
    stopMachine(machineId)
    loadData()
  }

  const handleSelectMachine = (machine) => {
    setSelectedMachine(machine)
    setShowCaja(true)
  }

  const handleCloseModal = () => {
    setShowCaja(false)
    setSelectedMachine(null)
    loadData()
  }

  const getMachineType = (typeId) => {
    return machineTypes.find(t => t.id === typeId)
  }

  const getActiveMachineCount = () => {
    return machines.filter(m => m.active).length
  }

  return (
    <div className="cajero-panel">
      <div className="cajero-header">
        <div className="stats">
          <div className="stat-card">
            <span className="stat-label">Máquinas Activas</span>
            <span className="stat-value">{getActiveMachineCount()}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Total Máquinas</span>
            <span className="stat-value">{machines.length}</span>
          </div>
          <button className="stat-card btn-open-roulette" onClick={() => setShowRoulette(true)}>
            <span className="stat-label">Premios</span>
            <span className="stat-value">🎡 Ruleta</span>
          </button>
          <button className="stat-card btn-open-wallet" onClick={() => setShowWallet(true)}>
            <span className="stat-label">Clientes</span>
            <span className="stat-value">💳 Saldo</span>
          </button>
        </div>
      </div>

      <div className="machines-container">
        {machines.map(machine => {
          const type = getMachineType(machine.type)
          const timeMinutes = machine.active ? calculateTime(machine.startTime) : 0
          const hours = Math.floor(timeMinutes / 60)
          const minutes = timeMinutes % 60
          const cost = machine.active ? calculateCost(timeMinutes, type) : 0

          return (
            <CajeroMachine
              key={machine.id}
              machine={machine}
              type={type}
              time={{ hours, minutes }}
              cost={cost}
              onStart={(mins, amount, client, paid) => handleStartMachine(machine.id, mins, amount, client, paid)}
              onStop={() => handleStopMachine(machine.id)}
              onCharge={() => handleSelectMachine(machine)}
              onUpdate={loadData}
            />
          )
        })}
      </div>

      {showCaja && selectedMachine && (
        <CajaRegistradora
          machine={selectedMachine}
          machineType={machineTypes.find(t => t.id === selectedMachine.type)}
          onClose={handleCloseModal}
        />
      )}

      {showRoulette && (
        <div className="modal-overlay" onClick={() => setShowRoulette(false)}>
          <div className="modal-content roulette-modal" onClick={(e) => e.stopPropagation()}>
            <button className="close-btn roulette-close" onClick={() => setShowRoulette(false)}>✕</button>
            <Roulette refreshKey={syncTick} />
          </div>
        </div>
      )}

      {showWallet && (
        <ClientWallet refreshKey={syncTick} onClose={() => setShowWallet(false)} />
      )}

      <CashSummary />
    </div>
  )
}
