import { useState, useEffect } from 'react'
import { getMachines, getMachineTypes, addMachine, deleteMachine, updateMachine, updateMachineType, getTransactions, formatCurrency } from '../services/storage'
import { startRealtimeSync, stopRealtimeSync } from '../services/realtime'
import MachineForm from './MachineForm'
import TransactionHistory from './TransactionHistory'
import UserManagement from './UserManagement'
import EditMachineModal from './EditMachineModal'
import '../styles/Dashboard.css'

export default function AdminDashboard() {
  const [machines, setMachines] = useState([])
  const [machineTypes, setMachineTypes] = useState([])
  const [activeTab, setActiveTab] = useState('machines')
  const [showForm, setShowForm] = useState(false)
  const [editingType, setEditingType] = useState(null)
  const [editingMachine, setEditingMachine] = useState(null)

  useEffect(() => {
    loadData()

    // Iniciar sincronización en tiempo real
    startRealtimeSync(() => {
      loadData()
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

  const handleUpdateType = (typeId, rate) => {
    const newRate = parseFloat(rate)
    if (newRate > 0) {
      updateMachineType(typeId, { hourlyRate: newRate })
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

          {showForm && (
            <MachineForm
              types={machineTypes}
              onSubmit={handleAddMachine}
            />
          )}

          <div className="machines-grid">
            {machines.map(machine => {
              const type = machineTypes.find(t => t.id === machine.type)
              return (
                <div key={machine.id} className="machine-card">
                  <div className="machine-header">
                    <h3>{machine.name}</h3>
                    <span className={`status ${machine.active ? 'active' : 'inactive'}`}>
                      {machine.active ? '🟢 Activa' : '⚪ Inactiva'}
                    </span>
                  </div>
                  <p className="machine-type">{type?.name}</p>
                  <p className="machine-rate">Tarifa: {formatCurrency(type?.hourlyRate)}/hora</p>
                  <div className="machine-actions">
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

      {activeTab === 'tarifas' && (
        <div className="tab-content">
          <h2>Configurar Tarifas por Tipo</h2>
          <div className="rates-grid">
            {machineTypes.map(type => (
              <div key={type.id} className="rate-card">
                <h3>{type.name}</h3>
                {editingType === type.id ? (
                  <div className="edit-rate">
                    <input
                      type="number"
                      step="0.1"
                      defaultValue={type.hourlyRate}
                      id={`rate-${type.id}`}
                      autoFocus
                    />
                    <button
                      onClick={() => {
                        const input = document.getElementById(`rate-${type.id}`)
                        handleUpdateType(type.id, input.value)
                      }}
                      className="btn-success"
                    >
                      Guardar
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="rate-value">{formatCurrency(type.hourlyRate)}/hora</p>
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
