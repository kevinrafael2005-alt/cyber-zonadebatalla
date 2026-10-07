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
  { id: 1, username: 'admin', password: 'admin123', role: 'admin', name: 'Administrador' }
]

export function initializeData() {
  if (!localStorage.getItem('machineTypes')) {
    localStorage.setItem('machineTypes', JSON.stringify(DEFAULT_MACHINE_TYPES))
  }
  if (!localStorage.getItem('machines')) {
    localStorage.setItem('machines', JSON.stringify(DEFAULT_MACHINES))
  }
  if (!localStorage.getItem('transactions')) {
    localStorage.setItem('transactions', JSON.stringify([]))
  }
  if (!localStorage.getItem('users')) {
    localStorage.setItem('users', JSON.stringify(DEFAULT_USERS))
  }
}

export function getMachines() {
  return JSON.parse(localStorage.getItem('machines') || '[]')
}

export function saveMachines(machines) {
  localStorage.setItem('machines', JSON.stringify(machines))
}

export function getMachineTypes() {
  return JSON.parse(localStorage.getItem('machineTypes') || '[]')
}

export function saveMachineTypes(types) {
  localStorage.setItem('machineTypes', JSON.stringify(types))
}

export function startMachine(machineId) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine) {
    machine.active = true
    machine.startTime = new Date().toISOString()
    saveMachines(machines)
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
  const users = JSON.parse(localStorage.getItem('users') || '[]')
  const user = users.find(u => u.username === username && u.password === password)
  return user || null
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
  return newUser
}

export function deleteUser(userId) {
  const users = getUsers()
  const filtered = users.filter(u => u.id !== userId)
  localStorage.setItem('users', JSON.stringify(filtered))
}

export function updateUser(userId, updates) {
  const users = getUsers()
  const user = users.find(u => u.id === userId)
  if (user) {
    Object.assign(user, updates)
    localStorage.setItem('users', JSON.stringify(users))
  }
  return user
}
