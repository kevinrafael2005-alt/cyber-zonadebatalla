import { db } from './firebase'
import { collection, onSnapshot } from 'firebase/firestore'

export function subscribeToActiveMachines(callback) {
  try {
    const unsubscribe = onSnapshot(
      collection(db, 'machines'),
      (snapshot) => {
        const machines = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        const activeMachines = machines.filter(m => m.active)
        callback(activeMachines)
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
