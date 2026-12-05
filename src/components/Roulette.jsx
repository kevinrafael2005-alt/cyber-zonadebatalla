import { useState, useEffect, useRef } from 'react'
import {
  getRoulettePrizes, addRoulettePrize, updateRoulettePrize, deleteRoulettePrize,
  pickRoulettePrize, getRouletteSpins, addRouletteSpin, getClients, addClientBonusMinutes
} from '../services/storage'
import WinCelebration from './WinCelebration'
import '../styles/Roulette.css'

const SPIN_MS = 5000

const formatMinutes = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m} min`)

// Punto del borde de la rueda; 0° es arriba (donde está la flecha) y crece en sentido horario
const pointAt = (deg, r = 50) => {
  const rad = (deg * Math.PI) / 180
  return [50 + r * Math.sin(rad), 50 - r * Math.cos(rad)]
}

// Cada premio ocupa una rebanada proporcional a su probabilidad
function buildSlices(prizes) {
  const total = prizes.reduce((sum, p) => sum + (p.chance || 1), 0)
  let start = 0
  return prizes.map(prize => {
    const size = ((prize.chance || 1) / total) * 360
    const slice = { prize, start, end: start + size, mid: start + size / 2 }
    start += size
    return slice
  })
}

// El texto va del centro hacia la orilla, a lo largo de su rebanada
const LABEL_OUTER = 46 // donde termina el texto (radio de la rueda: 50)
const LABEL_INNER = 9 // donde puede empezar, después del círculo del centro
const CHAR_WIDTH = 0.62 // ancho aproximado de una letra respecto al tamaño de fuente
const LINE_HEIGHT = 1.1
const MAX_FONT = 6
const MIN_FONT = 2.6
const SHARED_FONT_FLOOR = 4 // un nombre muy largo no encoge a todos por debajo de esto

// Formas de acomodar el nombre: en un renglón, o partido en dos por el espacio más parejo
function lineOptions(name) {
  const options = [[name]]
  const words = name.split(' ')
  if (words.length > 1) {
    let best = null
    for (let i = 1; i < words.length; i++) {
      const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
      const longest = Math.max(...lines.map(l => l.length))
      if (!best || longest < best.longest) best = { lines, longest }
    }
    options.push(best.lines)
  }
  return options
}

// ¿Cabe el texto a ese tamaño? Lo largo no debe pasar del centro y lo ancho
// debe caber en la rebanada donde empieza el texto, que es su parte más angosta
function fits(lines, size, sliceDeg) {
  const textLength = Math.max(...lines.map(l => l.length)) * CHAR_WIDTH * size
  const start = LABEL_OUTER - textLength
  if (start < LABEL_INNER) return false
  const angle = Math.min(sliceDeg, 120) * Math.PI / 180
  const width = 2 * start * Math.sin(angle / 2)
  return lines.length * size * LINE_HEIGHT <= width * 0.85
}

// La letra más grande que cabe, probando de mayor a menor (prefiere un renglón si empatan)
function bestFit(name, sliceDeg, maxSize = MAX_FONT) {
  for (let size = maxSize; size >= MIN_FONT; size -= 0.1) {
    const lines = lineOptions(name).find(option => fits(option, size, sliceDeg))
    if (lines) return { lines, size }
  }
  return null
}

// Si nada cabe ni con la letra mínima, va en un renglón recortado con "…"
function truncatedLabel(name, sliceDeg) {
  let text = name
  while (text.length > 1 && !fits([`${text}…`], MIN_FONT, sliceDeg)) {
    text = text.slice(0, -1).trimEnd()
  }
  return { lines: [text === name ? name : `${text}…`], size: MIN_FONT }
}

// Todas las etiquetas usan el mismo tamaño (el de la que menos espacio tiene),
// salvo las que ni así caben, que usan uno más chico
function layoutLabels(slices) {
  const best = slices.map(s => bestFit(s.prize.name, s.end - s.start))
  const fitted = best.filter(Boolean).map(b => b.size)
  const shared = fitted.length ? Math.max(Math.min(...fitted), SHARED_FONT_FLOOR) : MIN_FONT
  return slices.map((s, i) => {
    if (!best[i]) return truncatedLabel(s.prize.name, s.end - s.start)
    if (best[i].size <= shared) return best[i]
    return bestFit(s.prize.name, s.end - s.start, shared)
  })
}

function Wheel({ slices, rotation, spinning }) {
  const labels = layoutLabels(slices)
  return (
    <div className="wheel-wrap">
      <div className="wheel-pointer" aria-hidden="true">▼</div>
      <svg
        className="wheel"
        viewBox="0 0 100 100"
        style={{
          transform: `rotate(${rotation}deg)`,
          transitionDuration: spinning ? `${SPIN_MS}ms` : '0ms'
        }}
      >
        {slices.length === 1 ? (
          <circle cx="50" cy="50" r="50" fill={slices[0].prize.color} />
        ) : (
          slices.map(({ prize, start, end }) => {
            const [x1, y1] = pointAt(start)
            const [x2, y2] = pointAt(end)
            const largeArc = end - start > 180 ? 1 : 0
            return (
              <path
                key={prize.id}
                d={`M50 50 L${x1} ${y1} A50 50 0 ${largeArc} 1 ${x2} ${y2} Z`}
                fill={prize.color}
                stroke="#0f172a"
                strokeWidth="0.5"
              />
            )
          })
        )}
        {slices.map(({ prize, mid }, i) => {
          const { lines, size } = labels[i]
          // Los renglones se centran sobre la línea media de la rebanada
          const firstY = 50 - ((lines.length - 1) * size * LINE_HEIGHT) / 2
          return (
            <text
              key={prize.id}
              transform={`rotate(${mid - 90} 50 50)`}
              className="wheel-label"
              textAnchor="end"
              dominantBaseline="central"
              style={{ fontSize: `${size}px`, strokeWidth: `${size * 0.14}px` }}
            >
              {lines.map((line, j) => (
                <tspan key={j} x={50 + LABEL_OUTER} y={firstY + j * size * LINE_HEIGHT}>{line}</tspan>
              ))}
            </text>
          )
        })}
        <circle cx="50" cy="50" r="6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1" />
      </svg>
    </div>
  )
}

export default function Roulette({ canEdit = false, refreshKey }) {
  const [prizes, setPrizes] = useState([])
  const [spins, setSpins] = useState([])
  const [clients, setClients] = useState([])
  const [clientId, setClientId] = useState('')
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState(null)
  const [celebrating, setCelebrating] = useState(false)
  const [form, setForm] = useState({ name: '', chance: 1, minutes: 0 })
  const timer = useRef(null)

  const load = () => {
    setPrizes(getRoulettePrizes())
    setSpins(getRouletteSpins())
    setClients(getClients())
  }

  useEffect(() => {
    // Mientras gira no se cambian las rebanadas para que la flecha caiga donde debe
    if (!spinning) load()
  }, [refreshKey])

  useEffect(() => () => clearTimeout(timer.current), [])

  const slices = buildSlices(prizes)

  const handleSpin = () => {
    if (spinning || prizes.length === 0) return
    const winner = pickRoulettePrize(prizes)
    const slice = slices.find(s => s.prize.id === winner.id)
    // Cae en un punto al azar dentro de la rebanada, sin tocar las orillas
    const margin = (slice.end - slice.start) * 0.15
    const target = slice.start + margin + Math.random() * (slice.end - slice.start - 2 * margin)
    const current = ((rotation % 360) + 360) % 360
    const delta = (((360 - target) - current) % 360 + 360) % 360
    setResult(null)
    setSpinning(true)
    setRotation(rotation + 360 * 6 + delta)

    timer.current = setTimeout(() => {
      const client = clients.find(c => c.id === clientId)
      // Los premios de tiempo se cargan solos al saldo del cliente elegido
      const minutes = winner.minutes || 0
      const applied = minutes > 0 && !!client
      if (applied) addClientBonusMinutes(client.id, minutes)
      addRouletteSpin({ prizeName: winner.name, minutes, applied, clientId: client?.id, clientName: client?.name })
      setResult({ prize: winner, clientName: client?.name, minutes, applied })
      setCelebrating(true)
      setClients(getClients())
      setSpinning(false)
      setSpins(getRouletteSpins())
    }, SPIN_MS)
  }

  const handleAddPrize = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    addRoulettePrize({ name: form.name, chance: Number(form.chance), minutes: Number(form.minutes) })
    setForm({ name: '', chance: 1, minutes: 0 })
    load()
  }

  const handleDeletePrize = (prize) => {
    if (confirm(`¿Quitar "${prize.name}" de la ruleta?`)) {
      deleteRoulettePrize(prize.id)
      load()
    }
  }

  const totalChance = prizes.reduce((sum, p) => sum + (p.chance || 1), 0)

  return (
    <div className="roulette">
      <div className="section-header">
        <h2>🎡 Ruleta de Premios</h2>
      </div>

      <div className="roulette-layout">
        <div className="roulette-play">
          {prizes.length === 0 ? (
            <div className="empty-state">
              <p>{canEdit ? 'Agrega premios para armar la ruleta' : 'El dueño todavía no ha puesto premios en la ruleta'}</p>
            </div>
          ) : (
            <>
              <Wheel slices={slices} rotation={rotation} spinning={spinning} />
              {celebrating && result && (
                <WinCelebration result={result} onClose={() => setCelebrating(false)} />
              )}

              <select
                className="roulette-client"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                disabled={spinning}
              >
                <option value="">👤 Cliente (opcional)</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>

              <button className="btn-spin" onClick={handleSpin} disabled={spinning}>
                {spinning ? 'Girando...' : '🎡 ¡Girar!'}
              </button>

              {result && (
                <div className="roulette-result" style={{ borderColor: result.prize.color }}>
                  🎉 {result.clientName ? `${result.clientName} ganó` : 'Premio'}: <strong>{result.prize.name}</strong>
                  {result.applied && (
                    <p className="result-note ok">⏱ Se le cargaron {formatMinutes(result.minutes)} gratis. Los usa al iniciar una máquina.</p>
                  )}
                  {result.minutes > 0 && !result.applied && (
                    <p className="result-note warn">⚠️ No se cargó el tiempo porque no se eligió cliente.</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="roulette-side">
          {canEdit && (
            <div className="roulette-panel">
              <h3>Premios</h3>
              <form className="prize-form" onSubmit={handleAddPrize}>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Premio (ej: 30 min gratis)"
                />
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.chance}
                  onChange={(e) => setForm({ ...form, chance: e.target.value })}
                  title="Probabilidad: 2 sale el doble que 1"
                  aria-label="Probabilidad"
                />
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={form.minutes}
                  onChange={(e) => setForm({ ...form, minutes: e.target.value })}
                  title="Minutos gratis que se cargan al cliente (0 si no es tiempo)"
                  aria-label="Minutos gratis"
                />
                <button type="submit" className="btn-success">Agregar</button>
              </form>
              <div className="prize-form-labels">
                <span>Premio</span>
                <span>Prob.</span>
                <span>Min gratis</span>
                <span />
              </div>
              <p className="prize-hint">
                Probabilidad: un premio con 2 sale el doble de veces que uno con 1.
                Si pones minutos gratis, se le cargan solos al cliente que giró.
              </p>

              <ul className="prize-list">
                {prizes.map(prize => (
                  <li key={prize.id}>
                    <input
                      type="color"
                      value={prize.color}
                      onChange={(e) => {
                        updateRoulettePrize(prize.id, { color: e.target.value })
                        load()
                      }}
                      title="Color"
                      disabled={spinning}
                    />
                    <span className="prize-name">
                      {prize.name}
                      {prize.minutes > 0 && <span className="prize-time">⏱ {formatMinutes(prize.minutes)}</span>}
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      className="prize-chance"
                      defaultValue={prize.chance}
                      onBlur={(e) => {
                        const chance = Math.max(1, Math.round(Number(e.target.value)) || 1)
                        e.target.value = chance
                        if (chance !== prize.chance) {
                          updateRoulettePrize(prize.id, { chance })
                          load()
                        }
                      }}
                      disabled={spinning}
                    />
                    <span className="prize-percent">{Math.round(((prize.chance || 1) / totalChance) * 100)}%</span>
                    <button
                      className="btn-prize-delete"
                      onClick={() => handleDeletePrize(prize)}
                      disabled={spinning}
                      title="Quitar premio"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="roulette-panel">
            <h3>Últimos giros</h3>
            {spins.length === 0 ? (
              <p className="prize-hint">Todavía no se ha girado la ruleta</p>
            ) : (
              <ul className="spin-list">
                {spins.slice(0, 15).map(spin => (
                  <li key={spin.id}>
                    <span>
                      <strong>{spin.prizeName}</strong>
                      {spin.clientName && ` · ${spin.clientName}`}
                      {spin.minutes > 0 && (
                        <span className={spin.applied ? 'spin-applied' : 'spin-not-applied'}>
                          {spin.applied ? ' ✓ cargado' : ' sin cliente, no cargado'}
                        </span>
                      )}
                    </span>
                    <span className="spin-date">
                      {new Date(spin.timestamp).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
