import { useState, useEffect } from 'react'
import { getMachines, getMachineTypes, addMachine, deleteMachine, updateMachine, updateMachineType, reorderMachines, getTransactions, getHalfHourRate, formatCurrency } from '../services/storage'
import { startRealtimeSync, stopRealtimeSync } from '../services/realtime'
import MachineForm from './MachineForm'
import TransactionHistory from './TransactionHistory'
import UserManagement from './UserManagement'
import EditMachineModal from './EditMachineModal'
import ClientRegistry from './ClientRegistry'
import Roulette from './Roulette'
import '../styles/Dashboard.css'

export default function AdminDashboard() {
  const [machines, setMachines] = useState([])
  const [machineTypes, setMachineTypes] = useState([])
  const [activeTab, setActiveTab] = useState('machines')
  const [showForm, setShowForm] = useState(false)
  const [editingType, setEditingType] = useState(null)
  const [editingMachine, setEditingMachine] = useState(null)
  const [draggedId, setDraggedId] = useState(null)
  const [syncTick, setSyncTick] = useState(0)

  useEffect(() => {
    loadData()

    // Iniciar sincronización en tiempo real
    startRealtimeSync(() => {
      loadData()
      setSyncTick(t => t + 1)
    })

    return () => {
      stopRealtimeSync()
    }
  }, [])

  const loadData = () => {
    const machines = getMachines()
    const types = getMachineTypes()
    setMachines(machines)
    setMachineTypes(types)
    console.log('📦 Datos cargados:', { machines: machines.length, types: types.length })
  }

  const handleAddMachine = (machineData) => {
    addMachine(machineData)
    loadData()
    setShowForm(false)
  }

  const handleDeleteMachine = (id) => {
    if (confirm('¿Estás seguro de que quieres eliminar esta máquina?')) {
      deleteMachine(id)
      loadData()
    }
  }

  const handleEditMachine = (machine) => {
    setEditingMachine(machine)
  }

  const handleSaveMachine = (updatedMachine) => {
    updateMachine(editingMachine.id, {
      name: updatedMachine.name,
      type: updatedMachine.type
    })
    setEditingMachine(null)
    loadData()
  }

  const moveMachine = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= machines.length || fromIndex === toIndex) return
    const ids = machines.map(m => m.id)
    const [moved] = ids.splice(fromIndex, 1)
    ids.splice(toIndex, 0, moved)
    reorderMachines(ids)
    loadData()
  }

  const handleDrop = (targetIndex) => {
    const fromIndex = machines.findIndex(m => m.id === draggedId)
    setDraggedId(null)
    if (fromIndex !== -1) moveMachine(fromIndex, targetIndex)
  }

  const handleUpdateType = (typeId, rate, halfRate) => {
    const newRate = Math.round(parseFloat(rate))
    const newHalfRate = Math.round(parseFloat(halfRate))
    if (newRate > 0 && newHalfRate > 0 && newHalfRate <= newRate) {
      updateMachineType(typeId, { hourlyRate: newRate, halfHourRate: newHalfRate })
      loadData()
      setEditingType(null)
    }
  }

  return (
    <div className="dashboard">
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'usuarios' ? 'active' : ''}`}
          onClick={() => setActiveTab('usuarios')}
        >
          👥 Usuarios
        </button>
        <button
          className={`tab ${activeTab === 'machines' ? 'active' : ''}`}
          onClick={() => setActiveTab('machines')}
        >
          🖥️ Máquinas ({machines.length})
        </button>
        <button
          className={`tab ${activeTab === 'clientes' ? 'active' : ''}`}
          onClick={() => setActiveTab('clientes')}
        >
          🧾 Registros Clientes
        </button>
        <button
          className={`tab ${activeTab === 'ruleta' ? 'active' : ''}`}
          onClick={() => setActiveTab('ruleta')}
        >
          🎡 Ruleta
        </button>
        <button
          className={`tab ${activeTab === 'tarifas' ? 'active' : ''}`}
          onClick={() => setActiveTab('tarifas')}
        >
          💰 Tarifas
        </button>
        <button
          className={`tab ${activeTab === 'reportes' ? 'active' : ''}`}
          onClick={() => setActiveTab('reportes')}
        >
          📊 Reportes
        </button>
      </div>

      {activeTab === 'usuarios' && (
        <div className="tab-content">
          <UserManagement />
        </div>
      )}

      {activeTab === 'machines' && (
        <div className="tab-content">
          <div className="section-header">
            <h2>Máquinas Registradas</h2>
            <button
              className="btn-primary"
              onClick={() => setShowForm(!showForm)}
            >
              {showForm ? '✕ Cancelar' : '+ Agregar Máquina'}
            </button>
          </div>

          <p className="reorder-hint">Arrastra las tarjetas o usa las flechas para cambiar el orden de las máquinas.</p>

          {showForm && (
            <MachineForm
              types={machineTypes}
              onSubmit={handleAddMachine}
            />
          )}

          <div className="machines-grid">
            {machines.map((machine, index) => {
              const type = machineTypes.find(t => t.id === machine.type)
              return (
                <div
                  key={machine.id}
                  className={`machine-card ${draggedId === machine.id ? 'dragging' : ''}`}
                  draggable
                  onDragStart={() => setDraggedId(machine.id)}
                  onDragEnd={() => setDraggedId(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(index)}
                >
                  <div className="machine-header">
                    <h3><span className="drag-handle" title="Arrastra para mover">⠿</span> {machine.name}</h3>
                    <span className={`status ${machine.active ? 'active' : 'inactive'}`}>
                      {machine.active ? '🟢 Activa' : '⚪ Inactiva'}
                    </span>
                  </div>
                  <p className="machine-type">{type?.name}</p>
                  <p className="machine-rate">Tarifa: {formatCurrency(type?.hourlyRate)}/hora</p>
                  <div className="machine-actions">
                    <button
                      className="btn-move"
                      onClick={() => moveMachine(index, index - 1)}
                      disabled={index === 0}
                      title="Mover antes"
                    >
                      ◀
                    </button>
                    <button
                      className="btn-move"
                      onClick={() => moveMachine(index, index + 1)}
                      disabled={index === machines.length - 1}
                      title="Mover después"
                    >
                      ▶
                    </button>
                    <button
                      className="btn-edit"
                      onClick={() => handleEditMachine(machine)}
                    >
                      ✏️ Editar
                    </button>
                    <button
                      className="btn-danger"
                      onClick={() => handleDeleteMachine(machine.id)}
                    >
                      🗑️ Eliminar
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {activeTab === 'clientes' && (
        <div className="tab-content">
          <ClientRegistry refreshKey={syncTick} />
        </div>
      )}

      {activeTab === 'ruleta' && (
        <div className="tab-content">
          <Roulette canEdit refreshKey={syncTick} />
        </div>
      )}

      {activeTab === 'tarifas' && (
        <div className="tab-content">
          <h2>Configurar Tarifas por Tipo</h2>
          <div className="rates-grid">
            {machineTypes.map(type => (
              <div key={type.id} className="rate-card">
                <h3>{type.name}</h3>
                {editingType === type.id ? (
                  <div className="edit-rate">
                    <label htmlFor={`rate-${type.id}`}>Precio por hora</label>
                    <input
                      type="number"
                      step="1"
                      defaultValue={type.hourlyRate}
                      id={`rate-${type.id}`}
                      autoFocus
                    />
                    <label htmlFor={`half-rate-${type.id}`}>Precio media hora</label>
                    <input
                      type="number"
                      step="1"
                      defaultValue={getHalfHourRate(type)}
                      id={`half-rate-${type.id}`}
                    />
                    <button
                      onClick={() => {
                        const input = document.getElementById(`rate-${type.id}`)
                        const halfInput = document.getElementById(`half-rate-${type.id}`)
                        if (Number(halfInput.value) > Number(input.value)) {
                          alert('La media hora no puede costar más que la hora')
                          return
                        }
                        handleUpdateType(type.id, input.value, halfInput.value)
                      }}
                      className="btn-success"
                    >
                      Guardar
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="rate-value">{formatCurrency(type.hourlyRate)}/hora</p>
                    <p className="rate-value">{formatCurrency(getHalfHourRate(type))}/media hora</p>
                    <button
                      onClick={() => setEditingType(type.id)}
                      className="btn-secondary"
                    >
                      Editar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'reportes' && (
        <div className="tab-content">
          <h2>Historial de Transacciones</h2>
          <TransactionHistory transactions={getTransactions()} />
        </div>
      )}

      {editingMachine && (
        <EditMachineModal
          machine={editingMachine}
          types={machineTypes}
          onSave={handleSaveMachine}
          onClose={() => setEditingMachine(null)}
        />
      )}
    </div>
  )
}
