import { useEffect, useState } from 'react'
import { getTransactions, formatCurrency, clearTransactions } from '../services/storage'
import '../styles/CashSummary.css'

export default function CashSummary() {
  const [todayTransactions, setTodayTransactions] = useState([])
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    loadTodayTransactions()
  }, [])

  useEffect(() => {
    if (showModal) {
      loadTodayTransactions()
    }
  }, [showModal])

  const loadTodayTransactions = () => {
    const allTransactions = getTransactions()
    const today = new Date().toDateString()
    const filtered = allTransactions.filter(t =>
      new Date(t.timestamp).toDateString() === today
    )
    setTodayTransactions(filtered)
  }

  const handleClearTransactions = () => {
    if (window.confirm('⚠️ ¿Estás seguro de que quieres eliminar TODAS las transacciones? Esta acción no se puede deshacer.')) {
      clearTransactions()
      loadTodayTransactions()
    }
  }

  const totalRevenue = todayTransactions.reduce((sum, t) => sum + t.totalCost, 0)
  const totalCashReceived = todayTransactions.reduce((sum, t) => sum + t.cashReceived, 0)
  const totalChange = todayTransactions.reduce((sum, t) => sum + t.change, 0)
  const netCash = totalCashReceived - totalChange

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
              <div className="cash-stats">
                <div className="stat">
                  <label>Transacciones:</label>
                  <value>{todayTransactions.length}</value>
                </div>
                <div className="stat highlight">
                  <label>Ingresos:</label>
                  <value>{formatCurrency(totalRevenue)}</value>
                </div>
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
                      <span className="trans-machine">{t.machineName}</span>
                      <span className="trans-time">{new Date(t.timestamp).toLocaleTimeString('es-ES')}</span>
                    </div>
                    <div className="trans-amounts">
                      <span>{formatCurrency(t.totalCost)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="modal-buttons">
                <button className="btn-close" onClick={() => setShowModal(false)}>
                  Cerrar
                </button>
                <button className="btn-clear" onClick={handleClearTransactions}>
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
