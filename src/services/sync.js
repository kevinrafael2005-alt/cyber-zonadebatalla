import { getAllDocuments, addDocument, updateDocument, deleteDocument } from './firebase'
import { mergeTransactions } from './storage'

// Sistema de sincronización: localStorage + Firebase
// Los datos se guardan en localStorage (rápido) y se sincronizan con Firebase en background

export const SyncManager = {
  isSyncing: false,
  syncQueue: [],

  async syncFromFirebase() {
    try {
      // Solo traer de Firebase si tiene datos, no sobrescribir localStorage vacío
      const machines = await getAllDocuments('machines')
      if (machines && machines.length > 0) {
        localStorage.setItem('machines', JSON.stringify(machines))
      }

      const types = await getAllDocuments('machineTypes')
      if (types && types.length > 0) {
        localStorage.setItem('machineTypes', JSON.stringify(types))
      }

      const users = await getAllDocuments('users')
      if (users && users.length > 0) {
        localStorage.setItem('users', JSON.stringify(users))
      }

      const clients = await getAllDocuments('clients')
      if (clients) {
        localStorage.setItem('clients', JSON.stringify(clients))
      }

      const settings = await getAllDocuments('settings')
      const cash = settings?.find(s => s.id === 'cash')
      if (cash?.resetAt) {
        localStorage.setItem('cashResetAt', cash.resetAt)
      }
      const roulette = settings?.find(s => s.id === 'roulette')
      if (roulette?.prizes) {
        localStorage.setItem('roulettePrizes', JSON.stringify(roulette.prizes))
      }

      const spins = await getAllDocuments('rouletteSpins')
      if (spins) {
        localStorage.setItem('rouletteSpins', JSON.stringify(spins))
      }

      const transactions = await getAllDocuments('transactions')
      if (transactions) {
        localStorage.setItem('transactions', JSON.stringify(mergeTransactions(transactions)))
      }

      console.log('✅ Datos sincronizados desde Firebase')
      return true
    } catch (error) {
      console.warn('⚠️ Firebase no disponible, usando localStorage local:', error)
      return false
    }
  },

  async syncToFirebase(collectionName, items) {
    try {
      for (const item of items) {
        if (item.id) {
          await updateDocument(collectionName, item.id, item)
        } else {
          const newItem = await addDocument(collectionName, item)
          if (newItem) {
            item.id = newItem.id
          }
        }
      }
      return true
    } catch (error) {
      console.error(`Error sincronizando ${collectionName} a Firebase:`, error)
      return false
    }
  },

  // Sincronizar cambios en background (no bloquea la UI)
  queueSync(collectionName, items) {
    if (this.isSyncing) {
      this.syncQueue.push({ collectionName, items })
      return
    }

    this.isSyncing = true
    this.syncToFirebase(collectionName, items)
      .then(() => {
        if (this.syncQueue.length > 0) {
          const next = this.syncQueue.shift()
          this.queueSync(next.collectionName, next.items)
        } else {
          this.isSyncing = false
        }
      })
      .catch(() => {
        this.isSyncing = false
      })
  }
}

// Inicializar sincronización al cargar
export async function initializeSync() {
  try {
    // Traer datos de Firebase al iniciar
    const synced = await SyncManager.syncFromFirebase()

    if (synced !== false) {
      // Luego sincronizar cada 30 segundos
      setInterval(() => {
        SyncManager.syncFromFirebase().catch(err =>
          console.warn('Error sincronizando:', err)
        )
      }, 30000)
    }
  } catch (error) {
    console.warn('Firebase no disponible, usando localStorage:', error)
  }
}
