import { useState, useEffect } from 'react'
import { calculateTime, calculateCost, addTransaction, stopMachine, formatCurrency } from '../services/storage'
import Ticket from './Ticket'
import '../styles/CajaRegistradora.css'

export default function CajaRegistradora({ machine, machineType, onClose }) {
  const [timeMinutes, setTimeMinutes] = useState(0)
  const [totalCost, setTotalCost] = useState(0)
  const [cashReceived, setCashReceived] = useState('')
  const [change, setChange] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [transaction, setTransaction] = useState(null)

  useEffect(() => {
    if (machine.active && machine.startTime) {
      const interval = setInterval(() => {
        const minutes = calculateTime(machine.startTime)
        setTimeMinutes(minutes)
        const cost = calculateCost(minutes, machineType?.hourlyRate || 0)
        setTotalCost(cost)
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [machine])

  const handleCashChange = (e) => {
    const value = parseFloat(e.target.value) || 0
    setCashReceived(value)
    setChange(Math.max(0, value - totalCost))
  }

  const handlePayment = () => {
    if (cashReceived < totalCost) {
      alert('El dinero recibido es menor al total')
      return
    }

    stopMachine(machine.id)

    const trans = {
      machineId: machine.id,
      machineName: machine.name,
      machineType: machineType?.name,
      timeMinutes,
      hourlyRate: machineType?.hourlyRate,
      totalCost,
      cashReceived,
      change
    }

    addTransaction(trans)
    setTransaction(trans)
    setCompleted(true)
  }

  const handlePrint = () => {
    const element = document.getElementById('ticket-content')
    const printWindow = window.open('', '', 'width=400,height=600')
    printWindow.document.write(element.innerHTML)
    printWindow.document.close()
    printWindow.print()
  }

  if (completed && transaction) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content ticket-container" onClick={(e) => e.stopPropagation()}>
          <Ticket transaction={transaction} />
          <div className="ticket-actions">
            <button className="btn-print" onClick={handlePrint}>
              🖨 Imprimir
            </button>
            <button className="btn-close" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    )
  }

  const hours = Math.floor(timeMinutes / 60)
  const minutes = timeMinutes % 60

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="caja-header">
          <h2>💰 Caja Registradora</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="caja-body">
          <div className="caja-section">
            <h3>Máquina: {machine.name}</h3>
            <p className="machine-type-info">{machineType?.name}</p>
          </div>

          <div className="caja-section">
            <label>Tiempo Usado:</label>
            <div className="time-display">
              {hours.toString().padStart(2, '0')}h {minutes.toString().padStart(2, '0')}m
            </div>
          </div>

          <div className="caja-section">
            <label>Tarifa:</label>
            <p>{formatCurrency(machineType?.hourlyRate)}/hora</p>
          </div>

          <div className="caja-section total-section">
            <label>Total a Cobrar:</label>
            <div className="total-display">
              {formatCurrency(totalCost)}
            </div>
          </div>

          <div className="caja-section">
            <label htmlFor="cash-received">Dinero Recibido:</label>
            <input
              id="cash-received"
              type="number"
              step="0.01"
              value={cashReceived}
              onChange={handleCashChange}
              placeholder="0.00"
              autoFocus
            />
          </div>

          <div className="caja-section">
            <label>Vuelto:</label>
            <div className="change-display">
              {formatCurrency(change)}
            </div>
          </div>

          <div className="caja-actions">
            <button className="btn-cancel" onClick={onClose}>
              Cancelar
            </button>
            <button
              className="btn-confirm"
              onClick={handlePayment}
              disabled={cashReceived < totalCost}
            >
              Confirmar Pago
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
