import { formatCurrency } from '../services/storage'
import '../styles/Ticket.css'

export default function Ticket({ transaction }) {
  const date = new Date(transaction.timestamp || new Date())
  const hours = Math.floor(transaction.timeMinutes / 60)
  const minutes = transaction.timeMinutes % 60

  return (
    <div id="ticket-content" className="ticket">
      <div className="ticket-header">
        <h2>🎮 CYBER BILLING</h2>
        <p className="ticket-subtitle">RECIBO DE PAGO</p>
      </div>

      <div className="ticket-divider">━━━━━━━━━━━━━━━━━━━━━━</div>

      <div className="ticket-info">
        <div className="ticket-row">
          <span>Máquina:</span>
          <span className="bold">{transaction.machineName}</span>
        </div>
        <div className="ticket-row">
          <span>Tipo:</span>
          <span>{transaction.machineType}</span>
        </div>
        <div className="ticket-row">
          <span>Fecha:</span>
          <span>{date.toLocaleDateString('es-ES')}</span>
        </div>
        <div className="ticket-row">
          <span>Hora:</span>
          <span>{date.toLocaleTimeString('es-ES')}</span>
        </div>
      </div>

      <div className="ticket-divider">━━━━━━━━━━━━━━━━━━━━━━</div>

      <div className="ticket-details">
        <div className="detail-row">
          <span>Tiempo Usado:</span>
          <span>
            {hours.toString().padStart(2, '0')}h {minutes.toString().padStart(2, '0')}m
          </span>
        </div>
        <div className="detail-row">
          <span>Tarifa:</span>
          <span>{formatCurrency(transaction.hourlyRate)}/hora</span>
        </div>
      </div>

      <div className="ticket-divider">━━━━━━━━━━━━━━━━━━━━━━</div>

      <div className="ticket-amounts">
        <div className="amount-row subtotal">
          <span>Subtotal:</span>
          <span>{formatCurrency(transaction.totalCost)}</span>
        </div>
        <div className="amount-row total">
          <span>Total:</span>
          <span className="bold">{formatCurrency(transaction.totalCost)}</span>
        </div>
        <div className="amount-row payment">
          <span>Pagado con:</span>
          <span>{formatCurrency(transaction.cashReceived)}</span>
        </div>
        <div className="amount-row change">
          <span>Vuelto:</span>
          <span className="bold">{formatCurrency(transaction.change)}</span>
        </div>
      </div>

      <div className="ticket-divider">━━━━━━━━━━━━━━━━━━━━━━</div>

      <div className="ticket-footer">
        <p>¡Gracias por tu compra!</p>
        <p className="ticket-id">ID: {transaction.id}</p>
      </div>
    </div>
  )
}
