import { useState, useEffect } from 'react'
import { getAllDocuments } from '../services/firebase'
import { getMachineTypes, getMachines, getHalfHourRate, formatCurrency } from '../services/storage'
import '../styles/Portada.css'

// Portada pública: lo que ve la gente que llega desde Google o el QR.
// Precios y máquinas se leen en vivo de Firebase, así siempre están al día.
const DIRECCION = 'Francisco I. Madero #12, C.P. 28500, Cuauhtémoc, Colima'
const HORARIO = 'Todos los días de 10:00 a.m. a 10:00 p.m.'
const TELEFONO = '312 180 6223'
const TEL_LINK = 'tel:+523121806223'
const WHATSAPP = 'https://wa.me/523121806223'
const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent('Francisco I. Madero 12, 28500 Cuauhtémoc, Colima')

const ICONOS = { pc: '🖥️', ps5: '🎮', xbox: '🟩' }

export default function Portada() {
  const [types, setTypes] = useState(() => getMachineTypes())
  const [machines, setMachines] = useState(() => getMachines())

  useEffect(() => {
    getAllDocuments('machineTypes').then(t => { if (t?.length) setTypes(t) })
    getAllDocuments('machines').then(m => { if (m?.length) setMachines(m) })
  }, [])

  // Solo los servicios que tienen máquinas (se omite "Otro Servicio" si no hay)
  const servicios = types
    .filter(t => t.hourlyRate > 0 && (t.id !== 'other' || machines.some(m => m.type === t.id)))
    .map(t => {
      const deEsteTipo = machines.filter(m => m.type === t.id)
      return {
        ...t,
        total: deEsteTipo.length,
        libres: deEsteTipo.filter(m => !m.active).length
      }
    })

  return (
    <div className="portada">
      <header className="portada-hero">
        <p className="portada-kicker">Ciber de videojuegos en Cuauhtémoc, Colima</p>
        <h1>Cyber ZonaDeBatalla</h1>
        <p className="portada-lema">PC Gaming, PlayStation 5 y Xbox. Llega, escoge tu máquina y a jugar.</p>
        <div className="portada-cta">
          <a className="portada-btn primario" href={MAPS_URL} target="_blank" rel="noopener noreferrer">
            📍 Cómo llegar
          </a>
          <a className="portada-btn" href="/public">
            🔴 Ver máquinas en vivo
          </a>
          <a className="portada-btn" href={TEL_LINK}>
            📞 Llamar
          </a>
        </div>
        <p className="portada-horario">🕙 {HORARIO}</p>
      </header>

      <main>
        <section className="portada-seccion" aria-labelledby="precios">
          <h2 id="precios">Precios</h2>
          <div className="portada-servicios">
            {servicios.map(s => (
              <article key={s.id} className="servicio">
                <div className="servicio-top">
                  <span className="servicio-icono" aria-hidden="true">{ICONOS[s.id] || '🕹️'}</span>
                  <h3>{s.name}</h3>
                </div>
                <p className="servicio-precio">
                  {formatCurrency(s.hourlyRate)} <span>la hora</span>
                </p>
                <p className="servicio-media">{formatCurrency(getHalfHourRate(s))} media hora</p>
                {s.total > 0 && (
                  <p className={`servicio-libres ${s.libres > 0 ? 'si' : 'no'}`}>
                    {s.libres > 0
                      ? `${s.libres} de ${s.total} libre${s.libres > 1 ? 's' : ''} ahora`
                      : 'Todas ocupadas ahora'}
                  </p>
                )}
              </article>
            ))}
          </div>
          <p className="portada-nota">También puedes pagar el tiempo que quieras: te damos los minutos que alcancen con tu dinero.</p>
        </section>

        <section className="portada-seccion" aria-labelledby="ubicacion">
          <h2 id="ubicacion">Dónde estamos</h2>
          <div className="portada-ubicacion">
            <div>
              <p className="portada-direccion">{DIRECCION}</p>
              <p className="portada-contacto">🕙 {HORARIO}</p>
              <p className="portada-contacto">
                📞 <a href={TEL_LINK}>{TELEFONO}</a> · <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              </p>
            </div>
            <a className="portada-btn primario" href={MAPS_URL} target="_blank" rel="noopener noreferrer">
              Abrir en Google Maps
            </a>
          </div>
        </section>

        <section className="portada-seccion" aria-labelledby="extras">
          <h2 id="extras">Por qué venir</h2>
          <ul className="portada-lista">
            <li>🎡 Ruleta de premios con tiempo gratis</li>
            <li>🎁 Cada 10 horas acumuladas, 1 hora gratis</li>
            <li>💳 Saldo prepagado para tus próximas visitas</li>
            <li>⏱️ Revisa desde tu celular cuánto tiempo te queda</li>
          </ul>
        </section>
      </main>

      <footer className="portada-footer">
        <p>© {new Date().getFullYear()} Cyber ZonaDeBatalla · Cuauhtémoc, Colima</p>
        <a href="/sistema" className="portada-staff">Acceso del personal</a>
      </footer>
    </div>
  )
}
