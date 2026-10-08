const DEFAULT_MACHINE_TYPES = [
  { id: 'pc', name: 'PC Gaming', hourlyRate: 50 },
  { id: 'xbox', name: 'Xbox', hourlyRate: 80 },
  { id: 'ps5', name: 'PlayStation 5', hourlyRate: 80 },
  { id: 'other', name: 'Otro Servicio', hourlyRate: 50 }
]

const DEFAULT_MACHINES = [
  { id: 1, name: 'PC-01', type: 'pc', active: false, startTime: null },
  { id: 2, name: 'PC-02', type: 'pc', active: false, startTime: null },
  { id: 3, name: 'Xbox-01', type: 'xbox', active: false, startTime: null },
  { id: 4, name: 'Xbox-02', type: 'xbox', active: false, startTime: null },
  { id: 5, name: 'PS5-01', type: 'ps5', active: false, startTime: null },
  { id: 6, name: 'PS5-02', type: 'ps5', active: false, startTime: null },
  { id: 7, name: 'Otro-01', type: 'other', active: false, startTime: null }
]

const DEFAULT_USERS = [
  { id: 1, username: 'Cliente', password: 'Cliente123', role: 'admin', name: 'Administrador' },
  { id: 2, username: 'admin', password: 'admin123', role: 'admin', name: 'Admin' }
]

export function initializeData() {
  try {
    // Limpiar y reiniciar si hay problema
    const users = localStorage.getItem('users')
    const machines = localStorage.getItem('machines')

    // Si no hay datos o están vacíos, forzar reset
    if (!users || users === '[]' || users === '') {
      localStorage.setItem('users', JSON.stringify(DEFAULT_USERS))
      console.log('✅ Usuarios reinicializados:', DEFAULT_USERS)
    }

    if (!machines || machines === '[]' || machines === '') {
      localStorage.setItem('machines', JSON.stringify(DEFAULT_MACHINES))
    }

    // Tipos de máquinas - FORZAR que siempre existan
    const types = localStorage.getItem('machineTypes')
    if (!types || types === '[]' || types === '' || types === undefined) {
      localStorage.setItem('machineTypes', JSON.stringify(DEFAULT_MACHINE_TYPES))
      console.log('✅ Tipos de máquinas guardados:', DEFAULT_MACHINE_TYPES)
    }

    if (!localStorage.getItem('transactions')) {
      localStorage.setItem('transactions', JSON.stringify([]))
    }

    console.log('✅ Datos inicializados correctamente')
  } catch (error) {
    console.error('❌ Error inicializando datos:', error)
    // Si localStorage falla, intentar limpiar
    try {
      localStorage.clear()
      localStorage.setItem('users', JSON.stringify(DEFAULT_USERS))
      localStorage.setItem('machines', JSON.stringify(DEFAULT_MACHINES))
      localStorage.setItem('machineTypes', JSON.stringify(DEFAULT_MACHINE_TYPES))
      localStorage.setItem('transactions', JSON.stringify([]))
    } catch (e) {
      console.error('❌ No se puede acceder a localStorage:', e)
    }
  }
}

export function getMachines() {
  return JSON.parse(localStorage.getItem('machines') || '[]')
}

export function saveMachines(machines) {
  localStorage.setItem('machines', JSON.stringify(machines))
  // Sincronizar cambios a Firebase
  import('./firebase.js').then(fb => {
    // Actualizar máquinas existentes
    machines.forEach(machine => {
      fb.updateDocument('machines', String(machine.id), machine).catch(() => {})
    })
  }).catch(() => {})

export function getMachineTypes() {
  return JSON.parse(localStorage.getItem('machineTypes') || '[]')
}

export function saveMachineTypes(types) {
  localStorage.setItem('machineTypes', JSON.stringify(types))
  // Sincronizar a Firebase
  import('./firebase.js').then(fb => {
    fb.syncToFirebase('machineTypes', types).catch(err =>
      console.warn('⚠️ Error sincronizando tipos:', err)
    )
  })
}

export function startMachine(machineId, requestedMinutes = null) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine) {
    machine.active = true
    machine.startTime = new Date().toISOString()
    machine.requestedMinutes = requestedMinutes
    machine.timeExpired = false
    machine.paused = false
    machine.pausedTime = 0
    saveMachines(machines)
    syncMachineToFirebase(machine)
  }
  return machine
}

export function pauseMachine(machineId) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine && machine.active) {
    machine.paused = true
    machine.pausedAt = new Date().toISOString()
    saveMachines(machines)
    syncMachineToFirebase(machine)
  }
  return machine
}

export function resumeMachine(machineId) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine && machine.paused) {
    const pausedDuration = calculateTime(machine.pausedAt)
    machine.paused = false
    machine.pausedTime = (machine.pausedTime || 0) + pausedDuration
    machine.pausedAt = null
    saveMachines(machines)
    syncMachineToFirebase(machine)
  }
  return machine
}

export function stopMachine(machineId) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine) {
    machine.active = false
    machine.startTime = null
    saveMachines(machines)
    syncMachineToFirebase(machine)
  }
  return machine
}

export function calculateTime(startTime) {
  if (!startTime) return 0
  const start = new Date(startTime)
  const now = new Date()
  return Math.floor((now - start) / 1000 / 60)
}

export function calculateCost(minutes, hourlyRate) {
  const hours = minutes / 60
  return parseFloat((hours * hourlyRate).toFixed(2))
}

export function addTransaction(transaction) {
  const transactions = JSON.parse(localStorage.getItem('transactions') || '[]')
  const newTransaction = {
    ...transaction,
    id: Date.now(),
    timestamp: new Date().toISOString()
  }
  transactions.push(newTransaction)
  localStorage.setItem('transactions', JSON.stringify(transactions))

  // Sincronizar a Firebase
  import('./firebase.js').then(fb => {
    fb.addDocument('transactions', newTransaction).catch(err =>
      console.warn('⚠️ Error guardando transacción en Firebase:', err)
    )
  })

  return newTransaction
}

export function getTransactions() {
  return JSON.parse(localStorage.getItem('transactions') || '[]')
}

export function getTransactionsByDate(date) {
  const transactions = getTransactions()
  const targetDate = new Date(date).toDateString()
  return transactions.filter(t =>
    new Date(t.timestamp).toDateString() === targetDate
  )
}

export function addMachine(machine) {
  const machines = getMachines()
  const nextId = Math.max(...machines.map(m => m.id), 0) + 1
  const newMachine = { ...machine, id: nextId, active: false, startTime: null }
  machines.push(newMachine)
  saveMachines(machines)
  return newMachine
}

export function updateMachine(machineId, updates) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine) {
    Object.assign(machine, updates)
    saveMachines(machines)
  }
  return machine
}

export function deleteMachine(machineId) {
  const machines = getMachines()
  const filtered = machines.filter(m => m.id !== machineId)
  saveMachines(filtered)

  // Eliminar de Firebase explícitamente
  import('./firebase.js').then(fb => {
    fb.deleteDocument('machines', String(machineId)).catch(err => {
      console.warn('⚠️ Error eliminando de Firebase:', err)
    })
  }).catch(() => {})
}

export function updateMachineType(typeId, updates) {
  const types = getMachineTypes()
  const type = types.find(t => t.id === typeId)
  if (type) {
    Object.assign(type, updates)
    saveMachineTypes(types)
  }
  return type
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount)
}

export function authenticateUser(username, password) {
  try {
    const users = JSON.parse(localStorage.getItem('users') || '[]')
    console.log('👤 Usuarios disponibles:', users.map(u => u.username))
    const user = users.find(u => u.username === username && u.password === password)
    if (user) {
      console.log('✅ Usuario autenticado:', user.username)
    } else {
      console.log('❌ Usuario/contraseña no coinciden')
    }
    return user || null
  } catch (error) {
    console.error('❌ Error en autenticación:', error)
    return null
  }
}

export function getUsers() {
  return JSON.parse(localStorage.getItem('users') || '[]')
}

export function addUser(user) {
  const users = getUsers()
  const newUser = {
    id: Math.max(...users.map(u => u.id), 0) + 1,
    ...user
  }
  users.push(newUser)
  localStorage.setItem('users', JSON.stringify(users))

  // Sincronizar a Firebase
  import('./firebase.js').then(fb => {
    fb.updateDocument('users', String(newUser.id), newUser).catch(() => {})
  }).catch(() => {})

  return newUser
}

export function deleteUser(userId) {
  const users = getUsers()
  const filtered = users.filter(u => u.id !== userId)
  localStorage.setItem('users', JSON.stringify(filtered))

  // Sincronizar a Firebase
  import('./firebase.js').then(fb => {
    fb.deleteDocument('users', String(userId)).catch(() => {})
  }).catch(() => {})
}

export function updateUser(userId, updates) {
  const users = getUsers()
  const user = users.find(u => u.id === userId)
  if (user) {
    Object.assign(user, updates)
    localStorage.setItem('users', JSON.stringify(users))

    // Sincronizar a Firebase
    import('./firebase.js').then(fb => {
      fb.updateDocument('users', String(userId), user).catch(() => {})
    }).catch(() => {})
  }
  return user
}

export function clearTransactions() {
  localStorage.setItem('transactions', JSON.stringify([]))
  console.log('✅ Transacciones eliminadas')
}

export function syncMachineToFirebase(machine) {
  import('./firebase.js').then(fb => {
    fb.updateDocument('machines', String(machine.id), machine).catch(err => {
      console.warn('⚠️ No se pudo sincronizar máquina a Firebase:', err.message)
    })
  }).catch(err => {
    console.warn('⚠️ Firebase no disponible:', err.message)
  })
}
