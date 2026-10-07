import { useState } from 'react'
import '../styles/Forms.css'

export default function MachineForm({ types, onSubmit }) {
  const [name, setName] = useState('')
  const [type, setType] = useState(types[0]?.id || 'pc')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (name.trim() && type) {
      onSubmit({ name, type })
      setName('')
      setType(types[0]?.id || 'pc')
    }
  }

  return (
    <form className="machine-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label>Nombre de la Máquina:</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="ej: PC-08, Xbox-03"
          required
        />
      </div>

      <div className="form-group">
        <label>Tipo:</label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {types.map(t => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="btn-primary">
        Agregar Máquina
      </button>
    </form>
  )
}
