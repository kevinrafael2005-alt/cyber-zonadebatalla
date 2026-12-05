import { db } from './firebase'
import { collection, onSnapshot, query } from 'firebase/firestore'
import { mergeTransactions } from './storage'

let unsubscribers = {}

export function startRealtimeSync(onUpdate) {
  try {
    // Escuchar cambios en máquinas
    const machinesQuery = query(collection(db, 'machines'))
    unsubscribers.machines = onSnapshot(machinesQuery, (snapshot) => {
      // Sin conexión Firebase entrega su caché (vacía): no sobrescribir los datos locales
      if (snapshot.metadata.fromCache) return
      const machines = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('machines', JSON.stringify(machines))
      onUpdate('machines')
    }, (error) => {
      console.warn('⚠️ Error escuchando máquinas:', error)
    })

    // Escuchar cambios en tipos
    const typesQuery = query(collection(db, 'machineTypes'))
    unsubscribers.types = onSnapshot(typesQuery, (snapshot) => {
      if (snapshot.metadata.fromCache) return
      const types = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('machineTypes', JSON.stringify(types))
      onUpdate('types')
    }, (error) => {
      console.warn('⚠️ Error escuchando tipos:', error)
    })

    // Escuchar cambios en usuarios
    const usersQuery = query(collection(db, 'users'))
    unsubscribers.users = onSnapshot(usersQuery, (snapshot) => {
      if (snapshot.metadata.fromCache) return
      const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('users', JSON.stringify(users))
      onUpdate('users')
    }, (error) => {
      console.warn('⚠️ Error escuchando usuarios:', error)
    })

    // Escuchar cambios en clientes registrados
    unsubscribers.clients = onSnapshot(query(collection(db, 'clients')), (snapshot) => {
      if (snapshot.metadata.fromCache) return
      const clients = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('clients', JSON.stringify(clients))
      onUpdate('clients')
    }, (error) => {
      console.warn('⚠️ Error escuchando clientes:', error)
    })

    // Historial de giros de la ruleta
    unsubscribers.spins = onSnapshot(query(collection(db, 'rouletteSpins')), (snapshot) => {
      if (snapshot.metadata.fromCache) return
      const spins = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('rouletteSpins', JSON.stringify(spins))
      onUpdate('spins')
    }, (error) => {
      console.warn('⚠️ Error escuchando ruleta:', error)
    })

    // Escuchar cambios en transacciones
    const transactionsQuery = query(collection(db, 'transactions'))
    unsubscribers.transactions = onSnapshot(transactionsQuery, (snapshot) => {
      if (snapshot.metadata.fromCache) return
      const transactions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('transactions', JSON.stringify(mergeTransactions(transactions)))
      onUpdate('transactions')
    }, (error) => {
      console.warn('⚠️ Error escuchando transacciones:', error)
    })

    // Escuchar el corte de caja hecho desde cualquier PC
    unsubscribers.settings = onSnapshot(query(collection(db, 'settings')), (snapshot) => {
      if (snapshot.metadata.fromCache) return
      const cash = snapshot.docs.find(d => d.id === 'cash')?.data()
      if (cash?.resetAt) {
        localStorage.setItem('cashResetAt', cash.resetAt)
      }
      const roulette = snapshot.docs.find(d => d.id === 'roulette')?.data()
      if (roulette?.prizes) {
        localStorage.setItem('roulettePrizes', JSON.stringify(roulette.prizes))
      }
      onUpdate('settings')
    }, (error) => {
      console.warn('⚠️ Error escuchando configuración:', error)
    })

    console.log('✅ Sincronización en tiempo real activada')
    return true
  } catch (error) {
    console.warn('⚠️ No se pudo activar sincronización en tiempo real:', error)
    return false
  }
}

export function stopRealtimeSync() {
  Object.values(unsubscribers).forEach(unsubscribe => {
    if (unsubscribe) unsubscribe()
  })
  unsubscribers = {}
}
