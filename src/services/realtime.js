import { db } from './firebase'
import { collection, onSnapshot, query } from 'firebase/firestore'

let unsubscribers = {}

export function startRealtimeSync(onUpdate) {
  try {
    // Escuchar cambios en máquinas
    const machinesQuery = query(collection(db, 'machines'))
    unsubscribers.machines = onSnapshot(machinesQuery, (snapshot) => {
      const machines = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('machines', JSON.stringify(machines))
      onUpdate('machines')
    }, (error) => {
      console.warn('⚠️ Error escuchando máquinas:', error)
    })

    // Escuchar cambios en tipos
    const typesQuery = query(collection(db, 'machineTypes'))
    unsubscribers.types = onSnapshot(typesQuery, (snapshot) => {
      const types = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('machineTypes', JSON.stringify(types))
      onUpdate('types')
    }, (error) => {
      console.warn('⚠️ Error escuchando tipos:', error)
    })

    // Escuchar cambios en usuarios
    const usersQuery = query(collection(db, 'users'))
    unsubscribers.users = onSnapshot(usersQuery, (snapshot) => {
      const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('users', JSON.stringify(users))
      onUpdate('users')
    }, (error) => {
      console.warn('⚠️ Error escuchando usuarios:', error)
    })

    // Escuchar cambios en transacciones
    const transactionsQuery = query(collection(db, 'transactions'))
    unsubscribers.transactions = onSnapshot(transactionsQuery, (snapshot) => {
      const transactions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      localStorage.setItem('transactions', JSON.stringify(transactions))
      onUpdate('transactions')
    }, (error) => {
      console.warn('⚠️ Error escuchando transacciones:', error)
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
