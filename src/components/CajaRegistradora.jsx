import { useState, useEffect } from 'react'
import { calculateTime, calculateCost, addTransaction, stopMachine, removeMachinePlayer, formatCurrency, getExtrasTotal, getPrepaidAmount, getPaidAmount, getHalfHourRate, addClientMinutes, getClients, getClientBalance, spendClientBalance, REWARD_EVERY_HOURS, FREE_SOURCE_LABELS } from '../services/storage'
import Ticket from './Ticket'
import '../styles/CajaRegistradora.css'
import '../styles/ClientRegistry.css'

// player: si se cobra a un jugador extra de la consola (no a la sesión principal)
export default function CajaRegistradora({ machine: machineData, machineType, player = null, onClose }) {
  const machine = player
    ? { ...player, id: machineData.id, name: machineData.name, type: machineData.type, active: true }
    : machineData
  const [timeMinutes, setTimeMinutes] = useState(0)
  const [realTimeCost, setRealTimeCost] = useState(0)
  // Con tiempo pedido se cobra lo acordado aunque el tiempo real haya subido el precio
  const prepaid = getPrepaidAmount(machine, machineType)
  const [chargeRequested, setChargeRequested] = useState(prepaid != null)
  const [cashReceived, setCashReceived] = useState('')
  const [extraCharge, setExtraCharge] = useState('')
  const [extraConcept, setExtraConcept] = useState('')
  const [comment, setComment] = useState('')
  const [completed, setCompleted] = useState(false)
  const [transaction, setTransaction] = useState(null)
  const [rewardsWon, setRewardsWon] = useState(0)
  // Saldo prepagado del cliente: se usa primero y el resto se paga en efectivo
  const [clientBalance] = useState(() =>
    machine.clientId ? getClientBalance(getClients().find(c => c.id === machine.clientId)) : 0
  )
  const [payWithBalance, setPayWithBalance] = useState(true)

  useEffect(() => {
    if (machine.active && machine.startTime) {
      const update = () => {
        const minutes = calculateTime(machine.startTime)
        setTimeMinutes(minutes)
        setRealTimeCost(calculateCost(minutes, machineType))
      }
      update()
      const interval = setInterval(update, 1000)
      return () => clearInterval(interval)
    }
  }, [machineData, player])

  // Extras agregados mientras corría el tiempo + el que se capture al cobrar
  const runningExtras = machine.extras || []
  const checkoutExtra = Math.max(0, Math.round(parseFloat(extraCharge) || 0))
  const extraAmount = getExtrasTotal(machine) + checkoutExtra
  const allConcepts = [
    ...runningExtras.map(e => e.concept),
    checkoutExtra > 0 ? extraConcept.trim() : ''
  ].filter(Boolean).join(', ')
  const timeCost = chargeRequested && prepaid != null ? prepaid : realTimeCost
  const totalCost = timeCost + extraAmount
  // Lo que ya pagó al poner el tiempo: ese efectivo ya está en caja
  const alreadyPaid = getPaidAmount(machine)
  const pendingCost = Math.max(0, totalCost - alreadyPaid)
  const balanceUsed = payWithBalance ? Math.min(clientBalance, pendingCost) : 0
  const cashDue = pendingCost - balanceUsed
  // Si ya pagó de más (ej. se cobra tiempo real menor a lo pedido) se le devuelve la diferencia
  const refund = Math.max(0, alreadyPaid - totalCost)
  const change = Math.max(0, (parseFloat(cashReceived) || 0) - cashDue) + refund
  // Lo que habría costado el tiempo regalado: se registra pero no entra a caja
  const freeMinutes = machine.freeMinutes || 0
  const freeValue = freeMinutes > 0 ? calculateCost(freeMinutes, machineType) : 0

  const handleCashChange = (e) => {
    const value = parseFloat(e.target.value) || 0
    setCashReceived(value)
  }

  // Si no se capturó nada (ej. hora gratis con total $0) el campo queda en '' y hay que guardarlo como número
  const cashAmount = parseFloat(cashReceived) || 0

  const handlePayment = () => {
    if (cashAmount < cashDue) {
      alert('El dinero recibido es menor a lo que falta por pagar')
      return
    }

    if (player) {
      removeMachinePlayer(machine.id, player.playerId)
    } else {
      stopMachine(machine.id)
    }
    const paidWithBalance = machine.clientId && balanceUsed > 0
      ? spendClientBalance(machine.clientId, balanceUsed)
      : 0

    // Horas para el premio: con tiempo pedido cuenta como máximo lo que pidió (el tiempo
    // que siguió corriendo después de vencerse no se registra); con tiempo libre, el real.
    // Tampoco cuenta la hora gratis que ya se regaló
    const chargedRequested = chargeRequested && prepaid != null
    const billedMinutes = machine.requestedMinutes
      ? (chargedRequested ? machine.requestedMinutes : Math.min(timeMinutes, machine.requestedMinutes))
      : timeMinutes
    const creditedMinutes = Math.max(0, billedMinutes - freeMinutes)
    if (machine.clientId) {
      setRewardsWon(addClientMinutes(machine.clientId, creditedMinutes))
    }

    const trans = {
      machineId: machine.id,
      machineName: machine.name,
      machineType: machineType?.name,
      timeMinutes,
      hourlyRate: machineType?.hourlyRate,
      halfHourRate: getHalfHourRate(machineType),
      requestedMinutes: machine.requestedMinutes || null,
      chargedRequested,
      clientId: machine.clientId || null,
      clientName: machine.clientName || null,
      freeMinutes,
      freeSource: machine.freeSource || null,
      freeValue,
      creditedMinutes: machine.clientId ? creditedMinutes : 0,
      timeCost,
      extraCharge: extraAmount,
      extraConcept: allConcepts,
      comment: comment.trim(),
      totalCost,
      balanceUsed: paidWithBalance,
      balanceAfter: paidWithBalance ? clientBalance - paidWithBalance : null,
      paidInAdvance: alreadyPaid,
      // El efectivo que se pagó al iniciar también cuenta como dinero recibido en caja
      cashReceived: cashAmount + alreadyPaid,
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
          {rewardsWon > 0 && (
            <div className="reward-earned">
              🎉 ¡{transaction.clientName} completó {REWARD_EVERY_HOURS} horas y ganó {rewardsWon > 1 ? `${rewardsWon} horas gratis` : '1 hora gratis'}!
            </div>
          )}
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
            {machine.clientName && (
              <p className="machine-client">👤 {machine.clientName}</p>
            )}
            {freeMinutes > 0 && (
              <p className="free-prize-note">
                🎁 Premio ({FREE_SOURCE_LABELS[machine.freeSource] || 'premio'}): {Math.floor(freeMinutes / 60)}h {freeMinutes % 60}m = {formatCurrency(freeValue)} <span>(dinero no recibido)</span>
              </p>
            )}
          </div>

          <div className="caja-section">
            <label>Tiempo Usado:</label>
            <div className="time-display">
              {hours.toString().padStart(2, '0')}h {minutes.toString().padStart(2, '0')}m
            </div>
          </div>

          <div className="caja-section">
            <label>Tarifa:</label>
            <p>{formatCurrency(machineType?.hourlyRate)}/hora · {formatCurrency(getHalfHourRate(machineType))}/media hora</p>
          </div>

          {prepaid != null && (
            <div className="caja-section">
              <label>Cobrar tiempo:</label>
              <div className="charge-options">
                <label className={`charge-option ${chargeRequested ? 'active' : ''}`}>
                  <input
                    type="radio"
                    checked={chargeRequested}
                    onChange={() => setChargeRequested(true)}
                  />
                  <span>Lo que pidió ({Math.floor(machine.requestedMinutes / 60)}h {machine.requestedMinutes % 60}m)</span>
                  <strong>{formatCurrency(prepaid)}</strong>
                </label>
                <label className={`charge-option ${!chargeRequested ? 'active' : ''}`}>
                  <input
                    type="radio"
                    checked={!chargeRequested}
                    onChange={() => setChargeRequested(false)}
                  />
                  <span>Tiempo real ({hours}h {minutes}m)</span>
                  <strong>{formatCurrency(realTimeCost)}</strong>
                </label>
              </div>
            </div>
          )}

          {runningExtras.length > 0 && (
            <div className="caja-section">
              <label>Extras agregados:</label>
              {runningExtras.map((extra, i) => (
                <p key={i} className="running-extra">
                  <span>{extra.concept || 'Extra'}</span>
                  <span>{formatCurrency(extra.amount)}</span>
                </p>
              ))}
            </div>
          )}

          <div className="caja-section">
            <label htmlFor="extra-charge">{runningExtras.length > 0 ? 'Otro Cargo Extra:' : 'Cargo Extra:'}</label>
            <input
              id="extra-charge"
              type="number"
              step="1"
              min="0"
              value={extraCharge}
              onChange={(e) => setExtraCharge(e.target.value)}
              placeholder="0"
            />
            <input
              type="text"
              className="extra-concept"
              value={extraConcept}
              onChange={(e) => setExtraConcept(e.target.value)}
              placeholder="Concepto (ej: refresco, impresión...)"
            />
          </div>

          <div className="caja-section">
            <label htmlFor="comment">Comentarios:</label>
            <textarea
              id="comment"
              rows="2"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Notas sobre este cobro (opcional)"
            />
          </div>

          <div className="caja-section total-section">
            <label>Total a Cobrar:</label>
            <div className="total-display">
              {formatCurrency(totalCost)}
            </div>
            {extraAmount > 0 && (
              <p className="total-breakdown">
                Tiempo {formatCurrency(timeCost)} + Extra {formatCurrency(extraAmount)}
              </p>
            )}
          </div>

          {alreadyPaid > 0 && (
            <div className="caja-section">
              <p className="total-breakdown paid-in-advance">
                ✅ Ya pagó {formatCurrency(alreadyPaid)} al poner el tiempo · Falta: <strong>{formatCurrency(pendingCost)}</strong>
                {refund > 0 && <> · Devolver {formatCurrency(refund)}</>}
              </p>
            </div>
          )}

          {clientBalance > 0 && (
            <div className="caja-section">
              <label className={`charge-option balance-option ${payWithBalance ? 'active' : ''}`}>
                <input
                  type="checkbox"
                  checked={payWithBalance}
                  onChange={(e) => setPayWithBalance(e.target.checked)}
                />
                <span>💳 Pagar con saldo (tiene {formatCurrency(clientBalance)})</span>
                <strong>−{formatCurrency(Math.min(clientBalance, pendingCost))}</strong>
              </label>
              {payWithBalance && (
                <p className="total-breakdown">
                  Resta en efectivo: <strong>{formatCurrency(cashDue)}</strong> · Le quedan {formatCurrency(clientBalance - balanceUsed)} de saldo
                </p>
              )}
            </div>
          )}

          <div className="caja-section">
            <label htmlFor="cash-received">Dinero Recibido:</label>
            <input
              id="cash-received"
              type="number"
              step="1"
              value={cashReceived}
              onChange={handleCashChange}
              placeholder="0"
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
              disabled={cashAmount < cashDue}
            >
              Confirmar Pago
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
