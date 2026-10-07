import { useState } from 'react'
import '../styles/EditMachineModal.css'

export default function EditMachineModal({ machine, types, onSave, onClose }) {
  const [edited, setEdited] = useState(machine)

  const handleSave = () => {
    if (edited.name.trim()) {
      onSave(edited)
      onClose()
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content edit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>✏️ Editar Máquina</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label>Nombre de la Máquina:</label>
            <input
              type="text"
              value={edited.name}
              onChange={(e) => setEdited({ ...edited, name: e.target.value })}
              placeholder="ej: PC-08"
            />
          </div>

          <div className="form-group">
            <label>Tipo:</label>
            <select
              value={edited.type}
              onChange={(e) => setEdited({ ...edited, type: e.target.value })}
            >
              {types.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-actions">
            <button className="btn-cancel" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn-save" onClick={handleSave}>
              Guardar Cambios
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
