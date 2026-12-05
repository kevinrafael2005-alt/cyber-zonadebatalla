import { db } from './firebase'
import { collection, onSnapshot } from 'firebase/firestore'
import { sortMachines } from './storage'

export function subscribeToActiveMachines(callback) {
  try {
    const unsubscribe = onSnapshot(
      collection(db, 'machines'),
      (snapshot) => {
        // Sin conexión: mantener lo último mostrado en vez de vaciar la vista
        if (snapshot.metadata.fromCache) return
        const machines = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        const activeMachines = machines.filter(m => m.active)
        callback(sortMachines(activeMachines))
      },
      (error) => {
        console.warn('⚠️ Error en suscripción:', error.message)
        callback([])
      }
    )
    return unsubscribe
  } catch (error) {
    console.warn('⚠️ Firebase no disponible:', error.message)
    return () => {}
  }
}
