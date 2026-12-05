import { useState } from 'react'
import { getTransactions, formatCurrency, getCashResetAt, resetCash, isBalanceMovement } from '../services/storage'
import '../styles/CashSummary.css'

export default function CashSummary() {
  const [showModal, setShowModal] = useState(false)
  const [, setResetCount] = useState(0)

  // Se calcula en cada render (el panel del cajero re-renderiza cada segundo),
  // así el contador refleja cobros nuevos y cortes hechos desde otra PC
  const today = new Date().toDateString()
  const resetAt = getCashResetAt()
  const todayTransactions = getTransactions().filter(t =>
    new Date(t.timestamp).toDateString() === today &&
    (!resetAt || new Date(t.timestamp) > new Date(resetAt))
  )

  const handleResetCash = () => {
    if (window.confirm('¿Reiniciar la caja? El resumen empezará desde cero. Las ventas siguen guardadas en Reportes.')) {
      resetCash()
      setResetCount(c => c + 1)
    }
  }

  const totalRevenue = todayTransactions.reduce((sum, t) => sum + (Number(t.totalCost) || 0), 0)
  const totalCashReceived = todayTransactions.reduce((sum, t) => sum + (Number(t.cashReceived) || 0), 0)
  const totalChange = todayTransactions.reduce((sum, t) => sum + (Number(t.change) || 0), 0)
  const netCash = totalCashReceived - totalChange
  // Recargas entran como efectivo pero no son venta todavía; lo pagado con saldo es venta sin efectivo
  const totalRecharges = todayTransactions.reduce((sum, t) => sum + (isBalanceMovement(t) ? Number(t.balanceAmount) || 0 : 0), 0)
  const totalPaidWithBalance = todayTransactions.reduce((sum, t) => sum + (Number(t.balanceUsed) || 0), 0)

  return (
    <>
      <button className="cash-summary-btn" onClick={() => setShowModal(true)}>
        💰 Resumen de Caja ({todayTransactions.length})
      </button>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content cash-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>💰 Resumen de Caja - Hoy</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <div className="modal-body">
              {resetAt && new Date(resetAt).toDateString() === today && (
                <p className="cash-reset-info">Desde el corte de las {new Date(resetAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</p>
              )}
              <div className="cash-stats">
                <div className="stat">
                  <label>Transacciones:</label>
                  <value>{todayTransactions.length}</value>
                </div>
                <div className="stat highlight">
                  <label>Ingresos:</label>
                  <value>{formatCurrency(totalRevenue)}</value>
                </div>
                {totalRecharges !== 0 && (
                  <div className="stat">
                    <label>💳 Recargas de saldo:</label>
                    <value>{formatCurrency(totalRecharges)}</value>
                  </div>
                )}
                {totalPaidWithBalance > 0 && (
                  <div className="stat">
                    <label>💳 Pagado con saldo:</label>
                    <value>{formatCurrency(totalPaidWithBalance)}</value>
                  </div>
                )}
                <div className="stat">
                  <label>Efectivo Recibido:</label>
                  <value>{formatCurrency(totalCashReceived)}</value>
                </div>
                <div className="stat">
                  <label>Vuelto Entregado:</label>
                  <value>{formatCurrency(totalChange)}</value>
                </div>
                <div className="stat total">
                  <label>Efectivo en Caja:</label>
                  <value>{formatCurrency(netCash)}</value>
                </div>
              </div>

              <div className="transactions-list">
                <h3>Detalle de Transacciones</h3>
                {todayTransactions.map(t => (
                  <div key={t.id} className="transaction-item">
                    <div className="trans-info">
                      <span className="trans-machine">{t.machineName}{isBalanceMovement(t) && t.clientName ? ` · ${t.clientName}` : ''}</span>
                      <span className="trans-time">{new Date(t.timestamp).toLocaleTimeString('es-ES')}</span>
                    </div>
                    <div className="trans-amounts">
                      <span>{formatCurrency(isBalanceMovement(t) ? t.balanceAmount : t.totalCost)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="modal-buttons">
                <button className="btn-close" onClick={() => setShowModal(false)}>
                  Cerrar
                </button>
                <button className="btn-clear" onClick={handleResetCash}>
                  🗑️ Reiniciar Caja
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
