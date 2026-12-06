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
  return sortMachines(JSON.parse(localStorage.getItem('machines') || '[]'))
}

// Orden elegido por el usuario; las máquinas sin orden quedan al final en su posición original
export function sortMachines(machines) {
  return [...machines].sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity))
}

export function reorderMachines(orderedIds) {
  const machines = getMachines()
  orderedIds.forEach((id, index) => {
    const machine = machines.find(m => m.id === id)
    if (machine && machine.order !== index) {
      machine.order = index
      // Solo se sube el campo "order" para no pisar otros datos de la máquina
      import('./firebase.js').then(fb => {
        fb.updateDocument('machines', String(id), { order: index })
      }).catch(() => {})
    }
  })
  saveMachines(machines)
}

// Solo guarda localmente. Cada función sube a Firebase únicamente la máquina que cambió:
// subir la lista completa hacía que una PC con datos viejos sobrescribiera los de las demás
export function saveMachines(machines) {
  localStorage.setItem('machines', JSON.stringify(machines))
}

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

// client: { clientId, clientName, freeMinutes, freeSource } si la sesión es de un cliente registrado.
// freeSource dice de dónde salió el tiempo regalado: 'horas' (cada 10 horas) o 'ruleta'
// paid: si el cliente ya pagó el tiempo al iniciar (si no, se queda debiendo hasta cobrar)
export function startMachine(machineId, requestedMinutes = null, prepaidAmount = null, client = {}, paid = false) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine) {
    machine.active = true
    machine.startTime = new Date().toISOString()
    machine.requestedMinutes = requestedMinutes
    machine.prepaidAmount = prepaidAmount
    machine.paidAmount = paid && prepaidAmount ? prepaidAmount : 0
    machine.timeExpired = false
    machine.paused = false
    machine.pausedTime = 0
    machine.extras = []
    machine.clientId = client.clientId || null
    machine.clientName = client.clientName || null
    machine.freeMinutes = client.freeMinutes || 0
    machine.freeSource = client.freeSource || null
    machine.fromMachineName = null
    machine.players = []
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
  // Si hay más jugadores en la consola, el siguiente pasa a ser la sesión principal
  // y la consola sigue activa con su tiempo intacto
  if (machine && (machine.players || []).length > 0) {
    const [next, ...rest] = machine.players
    applySession(machine, next)
    machine.players = rest
    saveMachines(machines)
    syncMachineToFirebase(machine)
    return machine
  }
  if (machine) {
    machine.players = []
    machine.active = false
    machine.startTime = null
    machine.extras = []
    machine.clientId = null
    machine.clientName = null
    machine.freeMinutes = 0
    machine.freeSource = null
    machine.fromMachineName = null
    machine.paidAmount = 0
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

export function formatRemaining(minutes) {
  if (minutes <= 0) return '¡Vencido!'
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}h ${String(minutes % 60).padStart(2, '0')}m`
}

// Precio de media hora configurable; si no se definió, es la mitad de la hora
export function getHalfHourRate(type) {
  const hourly = type?.hourlyRate || 0
  return type?.halfHourRate ?? Math.round(hourly / 2)
}

// Pesos enteros, sin centavos. Las horas completas van a precio de hora y el resto
// sube proporcional: hasta 30 min hacia el precio de media hora, de 30 a 60 hacia el de hora
export function calculateCost(minutes, type) {
  const hourly = type?.hourlyRate || 0
  const half = Math.min(getHalfHourRate(type), hourly)
  const fullHours = Math.floor(minutes / 60)
  const rest = minutes % 60
  const restCost = rest <= 30
    ? (rest / 30) * half
    : half + ((rest - 30) / 30) * (hourly - half)
  return Math.round(fullHours * hourly + restCost)
}

// Inverso de calculateCost: cuántos minutos alcanzan con cierto dinero
export function minutesForAmount(amount, type) {
  const hourly = type?.hourlyRate || 0
  if (amount <= 0 || hourly <= 0) return 0
  const half = Math.min(getHalfHourRate(type), hourly)
  const fullHours = Math.floor(amount / hourly)
  const rest = amount - fullHours * hourly
  let restMinutes
  if (rest <= half) {
    restMinutes = half > 0 ? (rest / half) * 30 : 30
  } else {
    restMinutes = 30 + ((rest - half) / (hourly - half)) * 30
  }
  return fullHours * 60 + Math.floor(restMinutes)
}

// Lo que el cliente pidió (dinero). Sesiones viejas solo guardaban los minutos
export function getPrepaidAmount(machine, type) {
  if (!machine.requestedMinutes) return null
  return machine.prepaidAmount ?? calculateCost(machine.requestedMinutes, type)
}

// Agregar más tiempo a una sesión con tiempo pedido: se suman minutos y dinero
export function addMachineTime(machineId, amount, type, paid = false) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine && machine.active && machine.requestedMinutes) {
    const prepaid = getPrepaidAmount(machine, type)
    machine.requestedMinutes += minutesForAmount(amount, type)
    machine.prepaidAmount = prepaid + Math.round(amount)
    if (paid) machine.paidAmount = (machine.paidAmount || 0) + Math.round(amount)
    saveMachines(machines)
    syncMachineToFirebase(machine)
  }
  return machine
}

// Lo que ya se pagó por adelantado del tiempo pedido
export function getPaidAmount(machine) {
  return machine.paidAmount || 0
}

// Lo que se sigue debiendo del tiempo pedido
export function getOwedAmount(machine, type) {
  const prepaid = getPrepaidAmount(machine, type)
  if (prepaid == null) return 0
  return Math.max(0, prepaid - getPaidAmount(machine))
}

// Marcar que ya pagó todo el tiempo pedido
export function markMachinePaid(machineId, type) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine && machine.active) {
    const prepaid = getPrepaidAmount(machine, type)
    if (prepaid != null) {
      machine.paidAmount = prepaid
      saveMachines(machines)
      syncMachineToFirebase(machine)
    }
  }
  return machine
}

// Cargos extra agregados mientras corre el tiempo (refrescos, impresiones...)
export function addMachineExtra(machineId, amount, concept) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine) {
    machine.extras = [...(machine.extras || []), { amount: Math.round(amount), concept }]
    saveMachines(machines)
    syncMachineToFirebase(machine)
  }
  return machine
}

export function getExtrasTotal(machine) {
  return (machine.extras || []).reduce((sum, e) => sum + e.amount, 0)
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

  uploadTransaction(newTransaction)

  return newTransaction
}

// Usa el id de la transacción como id del documento: reintentar no crea duplicados
function uploadTransaction(transaction) {
  import('./firebase.js').then(fb => {
    fb.updateDocument('transactions', String(transaction.id), transaction)
  }).catch(err => {
    console.warn('⚠️ Error guardando transacción en Firebase:', err)
  })
}

// Combina las transacciones del servidor con las locales que aún no se subieron
// (cobros hechos sin internet) y reintenta subir esas pendientes
export function mergeTransactions(serverTransactions) {
  const serverIds = new Set(serverTransactions.map(t => String(t.id)))
  const pending = getTransactions().filter(t => !serverIds.has(String(t.id)))
  pending.forEach(uploadTransaction)
  return [...serverTransactions, ...pending]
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
  // Id único (no "último + 1"): dos PCs agregando a la vez ya no se pisan la misma máquina
  const order = Math.max(...machines.map(m => m.order ?? -1), machines.length - 1) + 1
  const newMachine = { ...machine, id: String(Date.now()), order, active: false, startTime: null }
  machines.push(newMachine)
  saveMachines(machines)
  syncMachineToFirebase(newMachine)
  return newMachine
}

export function updateMachine(machineId, updates) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (machine) {
    Object.assign(machine, updates)
    saveMachines(machines)
    syncMachineToFirebase(machine)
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
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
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

// Corte de caja: el resumen solo cuenta lo cobrado después de esta hora.
// Las transacciones no se borran, siguen en los reportes del admin
export function getCashResetAt() {
  return localStorage.getItem('cashResetAt')
}

export function resetCash() {
  const resetAt = new Date().toISOString()
  localStorage.setItem('cashResetAt', resetAt)
  import('./firebase.js').then(fb => {
    fb.updateDocument('settings', 'cash', { resetAt })
  }).catch(() => {})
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

// ===== Clientes registrados y premios por horas acumuladas =====
// Cada REWARD_EVERY_HOURS horas pagadas, el cliente gana una hora gratis
export const REWARD_EVERY_HOURS = 10
export const REWARD_MINUTES = 60

export function getClients() {
  return JSON.parse(localStorage.getItem('clients') || '[]')
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
}

function saveClients(clients) {
  localStorage.setItem('clients', JSON.stringify(clients))
}

function syncClientToFirebase(client) {
  import('./firebase.js').then(fb => {
    fb.updateDocument('clients', String(client.id), client)
  }).catch(() => {})
}

export function addClient({ name, phone }) {
  const clients = getClients()
  const newClient = {
    id: String(Date.now()),
    name: name.trim(),
    phone: (phone || '').trim(),
    totalMinutes: 0,
    rewardsUsed: 0,
    createdAt: new Date().toISOString()
  }
  clients.push(newClient)
  saveClients(clients)
  syncClientToFirebase(newClient)
  return newClient
}

export function updateClient(clientId, updates) {
  const clients = getClients()
  const client = clients.find(c => c.id === clientId)
  if (client) {
    Object.assign(client, updates)
    saveClients(clients)
    import('./firebase.js').then(fb => {
      fb.updateDocument('clients', String(clientId), updates)
    }).catch(() => {})
  }
  return client
}

export function deleteClient(clientId) {
  saveClients(getClients().filter(c => c.id !== clientId))
  import('./firebase.js').then(fb => {
    fb.deleteDocument('clients', String(clientId))
  }).catch(() => {})
}

// Horas ganadas = cada 10 horas acumuladas; disponibles = ganadas - ya usadas
export function getClientRewards(client) {
  const earned = Math.floor((client?.totalMinutes || 0) / (REWARD_EVERY_HOURS * 60))
  const used = client?.rewardsUsed || 0
  const intoCurrent = (client?.totalMinutes || 0) % (REWARD_EVERY_HOURS * 60)
  return {
    earned,
    used,
    available: Math.max(0, earned - used),
    minutesToNext: REWARD_EVERY_HOURS * 60 - intoCurrent,
    progress: intoCurrent / (REWARD_EVERY_HOURS * 60)
  }
}

// Se usa increment en Firebase para que dos PCs cobrando a la vez no se pisen las horas
function incrementClientField(clientId, field, amount) {
  const clients = getClients()
  const client = clients.find(c => c.id === clientId)
  if (!client) return null
  client[field] = (client[field] || 0) + amount
  saveClients(clients)
  import('./firebase.js').then(fb => {
    fb.incrementField('clients', String(clientId), field, amount)
  }).catch(() => {})
  return client
}

// Suma minutos pagados; regresa cuántas horas gratis nuevas ganó con este cobro
export function addClientMinutes(clientId, minutes) {
  const before = getClientRewards(getClients().find(c => c.id === clientId)).earned
  const client = minutes > 0 ? incrementClientField(clientId, 'totalMinutes', Math.round(minutes)) : null
  if (!client) return 0
  return getClientRewards(client).earned - before
}

// Ajuste manual de horas (por si se olvidó registrar una sesión). No baja de 0
export function adjustClientMinutes(clientId, minutes) {
  const client = getClients().find(c => c.id === clientId)
  if (!client) return null
  const delta = Math.max(-(client.totalMinutes || 0), Math.round(minutes))
  return delta ? incrementClientField(clientId, 'totalMinutes', delta) : client
}

export function redeemClientReward(clientId) {
  return incrementClientField(clientId, 'rewardsUsed', 1)
}

// Minutos gratis ganados en la ruleta: se guardan como saldo del cliente
export function addClientBonusMinutes(clientId, minutes) {
  return incrementClientField(clientId, 'bonusMinutes', Math.round(minutes))
}

export function redeemClientBonus(clientId, minutes) {
  return incrementClientField(clientId, 'bonusMinutes', -Math.round(minutes))
}

export function getClientBonusMinutes(client) {
  return Math.max(0, client?.bonusMinutes || 0)
}

// ===== Saldo prepagado (monedero) =====
// El cliente deja dinero a cuenta y se le descuenta al cobrar. La recarga entra a caja
// como efectivo en ese momento; al consumirlo ya no entra efectivo
export function getClientBalance(client) {
  return Math.max(0, Math.round(client?.balance || 0))
}

// amount > 0 = recarga (el cliente entrega efectivo); amount < 0 = devolución (se le regresa).
// Se registra como transacción para que cuadre el efectivo en caja
export function addClientBalance(clientId, amount) {
  const client = getClients().find(c => c.id === clientId)
  if (!client) return null
  const delta = Math.max(-getClientBalance(client), Math.round(amount))
  if (!delta) return client
  const updated = incrementClientField(clientId, 'balance', delta)
  addTransaction({
    type: 'saldo',
    machineName: delta > 0 ? '💳 Recarga de saldo' : '💳 Devolución de saldo',
    timeMinutes: 0,
    clientId,
    clientName: client.name,
    balanceAmount: delta,
    balanceAfter: getClientBalance(updated),
    totalCost: 0,
    cashReceived: delta > 0 ? delta : 0,
    change: delta < 0 ? -delta : 0
  })
  return updated
}

// Descuenta del saldo lo usado en un cobro (sin mover efectivo)
export function spendClientBalance(clientId, amount) {
  const client = getClients().find(c => c.id === clientId)
  const used = Math.min(getClientBalance(client), Math.round(amount))
  if (used <= 0) return 0
  incrementClientField(clientId, 'balance', -used)
  return used
}

export const isBalanceMovement = (t) => t.type === 'saldo'

// Todo lo de un cliente para su historial: cobros, movimientos de saldo y giros de ruleta
export function getClientHistory(clientId) {
  const transactions = getTransactions().filter(t => t.clientId === clientId)
  const sessions = transactions.filter(t => !isBalanceMovement(t))
  const balanceMoves = transactions.filter(isBalanceMovement)
  const spins = getRouletteSpins().filter(s => s.clientId === clientId)
  const entries = [
    ...transactions.map(t => ({ kind: isBalanceMovement(t) ? 'saldo' : 'visita', timestamp: t.timestamp, data: t })),
    ...spins.map(s => ({ kind: 'ruleta', timestamp: s.timestamp, data: s }))
  ].sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
  return {
    entries,
    visits: sessions.length,
    totalSpent: sessions.reduce((sum, t) => sum + (Number(t.totalCost) || 0), 0),
    totalMinutes: sessions.reduce((sum, t) => sum + (Number(t.timeMinutes) || 0), 0),
    totalRecharged: balanceMoves.reduce((sum, t) => sum + Math.max(0, t.balanceAmount || 0), 0),
    freeMinutes: sessions.reduce((sum, t) => sum + (t.freeMinutes || 0), 0),
    lastVisit: sessions.reduce((last, t) => (t.timestamp > last ? t.timestamp : last), '') || null
  }
}

export const FREE_SOURCE_LABELS ={ horas: `${REWARD_EVERY_HOURS} horas`, ruleta: 'ruleta' }

// ===== Ruleta de premios =====
// El dueño define los premios; "chance" es el peso relativo (2 = el doble de probable que 1)
const ROULETTE_COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316']

export function getRoulettePrizes() {
  return JSON.parse(localStorage.getItem('roulettePrizes') || '[]')
}

export function saveRoulettePrizes(prizes) {
  localStorage.setItem('roulettePrizes', JSON.stringify(prizes))
  import('./firebase.js').then(fb => {
    fb.updateDocument('settings', 'roulette', { prizes })
  }).catch(() => {})
}

// minutes > 0 hace que el premio sea tiempo gratis que se carga al cliente
export function addRoulettePrize({ name, chance, minutes }) {
  const prizes = getRoulettePrizes()
  prizes.push({
    id: String(Date.now()),
    name: name.trim(),
    chance: Math.max(1, Math.round(chance) || 1),
    minutes: Math.max(0, Math.round(minutes) || 0),
    color: ROULETTE_COLORS[prizes.length % ROULETTE_COLORS.length]
  })
  saveRoulettePrizes(prizes)
}

export function updateRoulettePrize(prizeId, updates) {
  saveRoulettePrizes(getRoulettePrizes().map(p => (p.id === prizeId ? { ...p, ...updates } : p)))
}

export function deleteRoulettePrize(prizeId) {
  saveRoulettePrizes(getRoulettePrizes().filter(p => p.id !== prizeId))
}

// Elige un premio al azar respetando la probabilidad de cada uno
export function pickRoulettePrize(prizes) {
  const total = prizes.reduce((sum, p) => sum + (p.chance || 1), 0)
  let roll = Math.random() * total
  for (const prize of prizes) {
    roll -= prize.chance || 1
    if (roll < 0) return prize
  }
  return prizes[prizes.length - 1]
}

export function getRouletteSpins() {
  return JSON.parse(localStorage.getItem('rouletteSpins') || '[]')
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
}

export function addRouletteSpin({ prizeName, minutes, applied, clientId, clientName }) {
  const spin = {
    id: String(Date.now()),
    prizeName,
    minutes: minutes || 0,
    applied: !!applied,
    clientId: clientId || null,
    clientName: clientName || null,
    timestamp: new Date().toISOString()
  }
  localStorage.setItem('rouletteSpins', JSON.stringify([...getRouletteSpins(), spin]))
  import('./firebase.js').then(fb => {
    fb.updateDocument('rouletteSpins', spin.id, spin)
  }).catch(() => {})
  return spin
}

// ===== Varios jugadores en una sola consola =====
// Cada jugador extra lleva su propio tiempo, pago y extras dentro de machine.players.
// La sesión principal sigue guardada en la máquina como siempre.

// Datos de una sesión (sirve para la principal y para cada jugador)
function readSession(source) {
  return {
    startTime: source.startTime || new Date().toISOString(),
    requestedMinutes: source.requestedMinutes ?? null,
    prepaidAmount: source.prepaidAmount ?? null,
    paidAmount: source.paidAmount || 0,
    extras: source.extras || [],
    clientId: source.clientId || null,
    clientName: source.clientName || null,
    freeMinutes: source.freeMinutes || 0,
    freeSource: source.freeSource || null,
    fromMachineName: source.fromMachineName || null
  }
}

// Pone una sesión como la principal de la máquina
function applySession(machine, session) {
  Object.assign(machine, readSession(session))
  machine.active = true
  machine.paused = false
  machine.pausedAt = null
  machine.pausedTime = 0
  machine.timeExpired = false
}

function newPlayerId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function getMachinePlayers(machine) {
  return machine?.players || []
}

// Nombre para mostrar de un jugador o de la sesión principal
export function getSessionLabel(session, fallback = 'Jugador') {
  if (session?.clientName) return session.clientName
  if (session?.fromMachineName) return `Venía de ${session.fromMachineName}`
  return fallback
}

// Agrega un jugador nuevo con su propio tiempo a una consola que ya está en uso
export function addMachinePlayer(machineId, requestedMinutes = null, prepaidAmount = null, client = {}, paid = false) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (!machine || !machine.active) return null
  const player = {
    ...readSession({
      startTime: new Date().toISOString(),
      requestedMinutes,
      prepaidAmount,
      paidAmount: paid && prepaidAmount ? prepaidAmount : 0,
      clientId: client.clientId,
      clientName: client.clientName,
      freeMinutes: client.freeMinutes,
      freeSource: client.freeSource
    }),
    playerId: newPlayerId()
  }
  machine.players = [...(machine.players || []), player]
  saveMachines(machines)
  syncMachineToFirebase(machine)
  return player
}

// Pasa la sesión de una consola (y sus jugadores extra) a otra sin perder el tiempo:
// el reloj sigue contando desde la hora en que empezaron.
// Si la consola destino está libre, la sesión pasa a ser la principal; si está ocupada, se agrega como jugador
export function moveMachineSession(fromId, toId) {
  const machines = getMachines()
  const source = machines.find(m => m.id === fromId)
  const target = machines.find(m => m.id === toId)
  if (!source || !target || source === target || !source.active) return null

  const moving = [
    { ...readSession(source), fromMachineName: source.name, playerId: newPlayerId() },
    ...(source.players || []).map(p => ({ ...p, fromMachineName: p.fromMachineName || source.name }))
  ]

  if (target.active) {
    target.players = [...(target.players || []), ...moving]
  } else {
    const [first, ...rest] = moving
    applySession(target, first)
    target.players = rest
  }

  // La consola de origen queda libre
  source.active = false
  source.startTime = null
  source.requestedMinutes = null
  source.prepaidAmount = null
  source.paidAmount = 0
  source.extras = []
  source.clientId = null
  source.clientName = null
  source.freeMinutes = 0
  source.freeSource = null
  source.fromMachineName = null
  source.paused = false
  source.pausedAt = null
  source.players = []

  saveMachines(machines)
  syncMachineToFirebase(source)
  syncMachineToFirebase(target)
  return target
}

// Cambia los datos de un jugador extra
function updatePlayer(machineId, playerId, change) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  const player = machine && (machine.players || []).find(p => p.playerId === playerId)
  if (!player) return null
  change(player)
  saveMachines(machines)
  syncMachineToFirebase(machine)
  return player
}

export function removeMachinePlayer(machineId, playerId) {
  const machines = getMachines()
  const machine = machines.find(m => m.id === machineId)
  if (!machine) return null
  machine.players = (machine.players || []).filter(p => p.playerId !== playerId)
  saveMachines(machines)
  syncMachineToFirebase(machine)
  return machine
}

export function addPlayerTime(machineId, playerId, amount, type, paid = false) {
  return updatePlayer(machineId, playerId, player => {
    if (!player.requestedMinutes) return
    const prepaid = getPrepaidAmount(player, type)
    player.requestedMinutes += minutesForAmount(amount, type)
    player.prepaidAmount = prepaid + Math.round(amount)
    if (paid) player.paidAmount = (player.paidAmount || 0) + Math.round(amount)
  })
}

export function markPlayerPaid(machineId, playerId, type) {
  return updatePlayer(machineId, playerId, player => {
    const prepaid = getPrepaidAmount(player, type)
    if (prepaid != null) player.paidAmount = prepaid
  })
}
