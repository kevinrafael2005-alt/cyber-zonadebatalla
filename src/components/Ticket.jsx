import { formatCurrency, FREE_SOURCE_LABELS, isBalanceMovement } from '../services/storage'
import '../styles/Ticket.css'

export default function Ticket({ transaction }) {
  const date = new Date(transaction.timestamp || new Date())
  const hours = Math.floor(transaction.timeMinutes / 60)
  const minutes = transaction.timeMinutes % 60

  if (isBalanceMovement(transaction)) {
    const recharge = transaction.balanceAmount > 0
    return (
      <div id="ticket-content" className="ticket">
        <div className="ticket-header">
          <h2>🎮 CYBER BILLING</h2>
          <p className="ticket-subtitle">{recharge ? 'RECARGA DE SALDO' : 'DEVOLUCIÓN DE SALDO'}</p>
        </div>
        <div className="ticket-divider">━━━━━━━━━━━━━━━━━━━━━━</div>
        <div className="ticket-info">
          <div className="ticket-row">
            <span>Cliente:</span>
            <span className="bold">{transaction.clientName}</span>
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
        <div className="ticket-amounts">
          <div className="amount-row total">
            <span>{recharge ? 'Recargado:' : 'Devuelto:'}</span>
            <span className="bold">{formatCurrency(Math.abs(transaction.balanceAmount))}</span>
          </div>
          <div className="amount-row payment">
            <span>Saldo actual:</span>
            <span className="bold">{formatCurrency(transaction.balanceAfter || 0)}</span>
          </div>
        </div>
        <div className="ticket-divider">━━━━━━━━━━━━━━━━━━━━━━</div>
        <div className="ticket-footer">
          <p>¡Gracias por tu preferencia!</p>
          <p className="ticket-id">ID: {transaction.id}</p>
        </div>
      </div>
    )
  }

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
        {transaction.clientName && (
          <div className="ticket-row">
            <span>Cliente:</span>
            <span className="bold">{transaction.clientName}</span>
          </div>
        )}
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
        {transaction.requestedMinutes > 0 && (
          <div className="detail-row">
            <span>Tiempo Pedido:</span>
            <span>
              {Math.floor(transaction.requestedMinutes / 60).toString().padStart(2, '0')}h {(transaction.requestedMinutes % 60).toString().padStart(2, '0')}m
            </span>
          </div>
        )}
        {transaction.freeMinutes > 0 && (
          <div className="detail-row">
            <span>🎁 Premio ({FREE_SOURCE_LABELS[transaction.freeSource] || 'premio'}):</span>
            <span>{Math.floor(transaction.freeMinutes / 60)}h {transaction.freeMinutes % 60}m gratis</span>
          </div>
        )}
        {transaction.creditedMinutes > 0 && (
          <div className="detail-row">
            <span>Horas acumuladas:</span>
            <span>+{Math.floor(transaction.creditedMinutes / 60)}h {transaction.creditedMinutes % 60}m</span>
          </div>
        )}
        <div className="detail-row">
          <span>Tarifa:</span>
          <span>{formatCurrency(transaction.hourlyRate)}/hora</span>
        </div>
      </div>

      <div className="ticket-divider">━━━━━━━━━━━━━━━━━━━━━━</div>

      <div className="ticket-amounts">
        <div className="amount-row subtotal">
          <span>Subtotal:</span>
          <span>{formatCurrency(transaction.timeCost ?? transaction.totalCost)}</span>
        </div>
        {transaction.extraCharge > 0 && (
          <div className="amount-row subtotal">
            <span>Extra{transaction.extraConcept ? ` (${transaction.extraConcept})` : ''}:</span>
            <span>{formatCurrency(transaction.extraCharge)}</span>
          </div>
        )}
        {transaction.freeValue > 0 && (
          <div className="amount-row subtotal">
            <span>Premio (dinero no recibido):</span>
            <span>{formatCurrency(transaction.freeValue)}</span>
          </div>
        )}
        <div className="amount-row total">
          <span>Total:</span>
          <span className="bold">{formatCurrency(transaction.totalCost)}</span>
        </div>
        {transaction.balanceUsed > 0 && (
          <div className="amount-row subtotal">
            <span>💳 Pagado con saldo:</span>
            <span>{formatCurrency(transaction.balanceUsed)}</span>
          </div>
        )}
        {transaction.balanceAfter != null && (
          <div className="amount-row subtotal">
            <span>Saldo restante:</span>
            <span>{formatCurrency(transaction.balanceAfter)}</span>
          </div>
        )}
        {transaction.paidInAdvance > 0 && (
          <div className="amount-row subtotal">
            <span>Pagado al iniciar:</span>
            <span>{formatCurrency(transaction.paidInAdvance)}</span>
          </div>
        )}
        <div className="amount-row payment">
          <span>Efectivo:</span>
          <span>{formatCurrency(transaction.cashReceived)}</span>
        </div>
        <div className="amount-row change">
          <span>Vuelto:</span>
          <span className="bold">{formatCurrency(transaction.change)}</span>
        </div>
      </div>

      <div className="ticket-divider">━━━━━━━━━━━━━━━━━━━━━━</div>

      {transaction.comment && (
        <>
          <div className="ticket-comment">
            <span>Comentario:</span>
            <p>{transaction.comment}</p>
          </div>
          <div className="ticket-divider">━━━━━━━━━━━━━━━━━━━━━━</div>
        </>
      )}

      <div className="ticket-footer">
        <p>¡Gracias por tu compra!</p>
        <p className="ticket-id">ID: {transaction.id}</p>
      </div>
    </div>
  )
}
