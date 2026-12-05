import { getClientHistory, getClientBalance, getClientRewards, formatCurrency, FREE_SOURCE_LABELS } from '../services/storage'
import '../styles/ClientWallet.css'

const formatHours = (minutes) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`
const formatDate = (iso) => new Date(iso).toLocaleString('es-MX', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
})

function EntryDetail({ entry }) {
  const t = entry.data
  if (entry.kind === 'ruleta') {
    return (
      <>
        <span className="history-title">🎡 Ruleta: {t.prizeName}</span>
        <span className="history-sub">
          {t.minutes > 0 ? `${formatHours(t.minutes)} gratis${t.applied ? '' : ' (no aplicado)'}` : 'Premio sin tiempo'}
        </span>
      </>
    )
  }
  if (entry.kind === 'saldo') {
    const recharge = t.balanceAmount > 0
    return (
      <>
        <span className="history-title">{recharge ? '💳 Recarga de saldo' : '↩️ Devolución de saldo'}</span>
        <span className={`history-amount ${recharge ? 'positive' : 'negative'}`}>
          {recharge ? '+' : '−'}{formatCurrency(Math.abs(t.balanceAmount))}
        </span>
        {t.balanceAfter != null && <span className="history-sub">Saldo: {formatCurrency(t.balanceAfter)}</span>}
      </>
    )
  }
  return (
    <>
      <span className="history-title">🎮 {t.machineName} · {formatHours(t.timeMinutes || 0)}</span>
      <span className="history-amount">{formatCurrency(Number(t.totalCost) || 0)}</span>
      <span className="history-sub">
        {[
          t.extraCharge > 0 && `Extra ${formatCurrency(t.extraCharge)}${t.extraConcept ? ` (${t.extraConcept})` : ''}`,
          t.balanceUsed > 0 && `💳 ${formatCurrency(t.balanceUsed)} con saldo`,
          t.freeMinutes > 0 && `🎁 ${formatHours(t.freeMinutes)} gratis (${FREE_SOURCE_LABELS[t.freeSource] || 'premio'})`,
          t.comment
        ].filter(Boolean).join(' · ')}
      </span>
    </>
  )
}

export default function ClientHistory({ client, onClose }) {
  const history = getClientHistory(client.id)
  const rewards = getClientRewards(client)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="caja-header">
          <h2>📋 {client.name}</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        {client.phone && <p className="history-phone">📞 {client.phone}</p>}

        <div className="history-stats">
          <div><span>Visitas</span><strong>{history.visits}</strong></div>
          <div><span>Gastado</span><strong>{formatCurrency(history.totalSpent)}</strong></div>
          <div><span>Tiempo jugado</span><strong>{formatHours(history.totalMinutes)}</strong></div>
          <div><span>Saldo</span><strong>{formatCurrency(getClientBalance(client))}</strong></div>
          <div><span>Recargado</span><strong>{formatCurrency(history.totalRecharged)}</strong></div>
          <div><span>Premios usados</span><strong>{rewards.used} / {rewards.earned}</strong></div>
        </div>
        <p className="history-phone">
          {history.lastVisit ? `Última visita: ${formatDate(history.lastVisit)}` : 'Todavía no tiene visitas registradas'}
          {client.createdAt && ` · Cliente desde ${new Date(client.createdAt).toLocaleDateString('es-MX')}`}
        </p>

        <div className="history-list">
          {history.entries.length === 0 ? (
            <p className="history-empty">Sin movimientos todavía</p>
          ) : history.entries.map(entry => (
            <div key={`${entry.kind}-${entry.data.id}`} className={`history-entry history-${entry.kind}`}>
              <span className="history-date">{formatDate(entry.timestamp)}</span>
              <div className="history-body">
                <EntryDetail entry={entry} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
