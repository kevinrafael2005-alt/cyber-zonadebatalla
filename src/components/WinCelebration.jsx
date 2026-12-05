import { useEffect, useMemo, useRef } from 'react'
import '../styles/WinCelebration.css'

const FIREWORK_COLORS = ['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#ec4899', '#a78bfa', '#fde047']
const PARTICLES_PER_BURST = 14

// Explosiones alrededor de la caja: posición en pantalla y segundo en que estallan
const BURSTS = [
  { x: 22, y: 28, delay: 1.0 },
  { x: 78, y: 24, delay: 1.25 },
  { x: 14, y: 62, delay: 1.55 },
  { x: 86, y: 60, delay: 1.8 },
  { x: 50, y: 14, delay: 2.1 },
  { x: 30, y: 80, delay: 2.4 },
  { x: 70, y: 82, delay: 2.65 },
  { x: 24, y: 30, delay: 3.0 },
  { x: 76, y: 34, delay: 3.25 }
]

const formatMinutes = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m} min`)

export default function WinCelebration({ result, onClose }) {
  const closeRef = useRef(null)

  // Las partículas se calculan una vez para que no cambien en cada render
  const bursts = useMemo(() => BURSTS.map((burst, i) => ({
    ...burst,
    color: FIREWORK_COLORS[i % FIREWORK_COLORS.length],
    particles: Array.from({ length: PARTICLES_PER_BURST }, (_, j) => ({
      angle: (360 / PARTICLES_PER_BURST) * j + Math.random() * 12,
      distance: 70 + Math.random() * 50
    }))
  })), [])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    // El botón recibe el foco cuando ya apareció el premio
    const focusTimer = setTimeout(() => closeRef.current?.focus(), 1300)
    return () => {
      window.removeEventListener('keydown', onKey)
      clearTimeout(focusTimer)
    }
  }, [onClose])

  return (
    <div className="win-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="¡Ganaste un premio!">
      <div className="fireworks" aria-hidden="true">
        {bursts.map((burst, i) => (
          <div
            key={i}
            className="firework-burst"
            style={{ left: `${burst.x}%`, top: `${burst.y}%`, color: burst.color }}
          >
            {burst.particles.map((p, j) => (
              <span
                key={j}
                className="firework-particle"
                style={{
                  '--angle': `${p.angle}deg`,
                  '--distance': `${p.distance}px`,
                  animationDelay: `${burst.delay}s`
                }}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="win-stage" onClick={(e) => e.stopPropagation()}>
        <div className="gift" aria-hidden="true">
          <div className="gift-glow" />
          <div className="gift-shake">
            <div className="gift-lid">
              <div className="gift-bow gift-bow-left" />
              <div className="gift-bow gift-bow-right" />
            </div>
            <div className="gift-body" />
          </div>
        </div>

        <div className="win-card" style={{ borderColor: result.prize.color }}>
          <p className="win-title">🎉 ¡{result.clientName ? `${result.clientName} ganó` : 'Ganaste'}!</p>
          <p className="win-prize">{result.prize.name}</p>
          {result.applied && (
            <p className="win-note">⏱ Se le cargaron {formatMinutes(result.minutes)} gratis</p>
          )}
          {result.minutes > 0 && !result.applied && (
            <p className="win-note warn">⚠️ No se cargó el tiempo porque no se eligió cliente</p>
          )}
          <button ref={closeRef} className="win-close" onClick={onClose}>¡Genial!</button>
        </div>
      </div>
    </div>
  )
}
