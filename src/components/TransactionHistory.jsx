import { useState } from 'react'
import Ticket from './Ticket'
import { formatCurrency, isBalanceMovement } from '../services/storage'
import '../styles/TransactionHistory.css'

export default function TransactionHistory({ transactions }) {
  const [selectedTransaction, setSelectedTransaction] = useState(null)
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0])

  const filteredTransactions = transactions.filter(t => {
    const transDate = new Date(t.timestamp).toISOString().split('T')[0]
    return transDate === filterDate
  })

  const totalCash = filteredTransactions.reduce((sum, t) => sum + (Number(t.cashReceived) || 0), 0)
  const totalRevenue = filteredTransactions.reduce((sum, t) => sum + (Number(t.totalCost) || 0), 0)
  const totalChange = filteredTransactions.reduce((sum, t) => sum + (Number(t.change) || 0), 0)
  const totalPrizes = filteredTransactions.reduce((sum, t) => sum + (t.freeValue || 0), 0)
  const totalRecharges = filteredTransactions.reduce((sum, t) => sum + (isBalanceMovement(t) ? Number(t.balanceAmount) || 0 : 0), 0)
  const totalPaidWithBalance = filteredTransactions.reduce((sum, t) => sum + (Number(t.balanceUsed) || 0), 0)

  return (
    <div className="transaction-history">
      <div className="history-header">
        <div className="filter-group">
          <label htmlFor="date-filter">Filtrar por fecha:</label>
          <input
            id="date-filter"
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />
        </div>
        <div className="summary">
          <div className="summary-item">
            <span>Transacciones:</span>
            <strong>{filteredTransactions.length}</strong>
          </div>
          <div className="summary-item">
            <span>Ingresos:</span>
            <strong>{formatCurrency(totalRevenue)}</strong>
          </div>
          <div className="summary-item">
            <span>Efectivo Recibido:</span>
            <strong>{formatCurrency(totalCash)}</strong>
          </div>
          <div className="summary-item">
            <span>Vuelto Entregado:</span>
            <strong>{formatCurrency(totalChange)}</strong>
          </div>
          {totalRecharges !== 0 && (
            <div className="summary-item">
              <span>💳 Recargas de saldo:</span>
              <strong>{formatCurrency(totalRecharges)}</strong>
            </div>
          )}
          {totalPaidWithBalance > 0 && (
            <div className="summary-item">
              <span>💳 Pagado con saldo:</span>
              <strong>{formatCurrency(totalPaidWithBalance)}</strong>
            </div>
          )}
          {totalPrizes > 0 && (
            <div className="summary-item">
              <span>Premios (dinero no recibido):</span>
              <strong>{formatCurrency(totalPrizes)}</strong>
            </div>
          )}
        </div>
      </div>

      <div className="transactions-table">
        <table>
          <thead>
            <tr>
              <th>Hora</th>
              <th>Máquina</th>
              <th>Tipo</th>
              <th>Tiempo</th>
              <th>Extra</th>
              <th>Premio</th>
              <th>Total</th>
              <th>Pagado</th>
              <th>Vuelto</th>
              <th>Comentario</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan="11" className="no-data">
                  No hay transacciones para esta fecha
                </td>
              </tr>
            ) : (
              filteredTransactions.map(t => {
                const time = new Date(t.timestamp)
                const hours = Math.floor(t.timeMinutes / 60)
                const minutes = t.timeMinutes % 60
                return (
                  <tr key={t.id}>
                    <td>{time.toLocaleTimeString('es-ES')}</td>
                    <td className="machine-name">{t.machineName}{isBalanceMovement(t) && t.clientName ? ` · ${t.clientName}` : ''}</td>
                    <td>{t.machineType}</td>
                    <td>
                      {hours.toString().padStart(2, '0')}h {minutes.toString().padStart(2, '0')}m
                    </td>
                    <td className="amount" title={t.extraConcept || ''}>
                      {t.extraCharge > 0 ? formatCurrency(t.extraCharge) : '—'}
                    </td>
                    <td className="amount prize-cell" title={t.clientName ? `Cliente: ${t.clientName}` : ''}>
                      {t.freeValue > 0 ? (
                        <>
                          {formatCurrency(t.freeValue)}
                          <span className="not-received">(dinero no recibido)</span>
                        </>
                      ) : '—'}
                    </td>
                    <td className="amount">
                      {isBalanceMovement(t) ? '—' : formatCurrency(t.totalCost)}
                      {t.balanceUsed > 0 && <span className="not-received">({formatCurrency(t.balanceUsed)} con saldo)</span>}
                    </td>
                    <td className="amount">{formatCurrency(t.cashReceived)}</td>
                    <td className="amount">{formatCurrency(t.change)}</td>
                    <td className="comment">{t.comment || '—'}</td>
                    <td>
                      <button
                        className="btn-view-ticket"
                        onClick={() => setSelectedTransaction(t)}
                      >
                        📄 Ver
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {selectedTransaction && (
        <div className="modal-overlay" onClick={() => setSelectedTransaction(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="close-btn"
              onClick={() => setSelectedTransaction(null)}
            >
              ✕
            </button>
            <Ticket transaction={selectedTransaction} />
          </div>
        </div>
      )}
    </div>
  )
}
