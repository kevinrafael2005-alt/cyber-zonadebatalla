import { initializeApp } from 'firebase/app'
import { getFirestore, collection, getDocsFromServer, addDoc, updateDoc, deleteDoc, doc, query, where, setDoc, increment } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyD2LEe_LgCSDPEbYM_4QXm2ZnIYS1-yFsA",
  authDomain: "cyber-zonadebatalla.firebaseapp.com",
  projectId: "cyber-zonadebatalla",
  storageBucket: "cyber-zonadebatalla.firebasestorage.app",
  messagingSenderId: "619273113082",
  appId: "1:619273113082:web:51227150b3fef3b64e2843",
  measurementId: "G-HV5LZ1EJQF"
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)

// Funciones para Firestore
export async function getAllDocuments(collectionName) {
  try {
    // Solo del servidor: sin conexión lanza error en vez de devolver una caché vacía
    const querySnapshot = await getDocsFromServer(collection(db, collectionName))
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error(`Error obteniendo ${collectionName}:`, error)
    return null
  }
}

export async function addDocument(collectionName, data) {
  try {
    const docRef = await addDoc(collection(db, collectionName), {
      ...data,
      createdAt: new Date().toISOString()
    })
    return { id: docRef.id, ...data }
  } catch (error) {
    console.error(`Error agregando a ${collectionName}:`, error)
    return null
  }
}

export async function updateDocument(collectionName, docId, data) {
  try {
    const docRef = doc(db, collectionName, docId)
    // Usar setDoc con merge para crear o actualizar
    await setDoc(docRef, { ...data, id: docId }, { merge: true })
    return { id: docId, ...data }
  } catch (error) {
    console.warn(`Error actualizando ${collectionName}:`, error)
    return null
  }
}

// Suma atómica en el servidor: no depende de que la copia local esté al día
export async function incrementField(collectionName, docId, field, amount) {
  try {
    await setDoc(doc(db, collectionName, docId), { [field]: increment(amount) }, { merge: true })
    return true
  } catch (error) {
    console.warn(`Error incrementando ${collectionName}.${field}:`, error)
    return false
  }
}

export async function deleteDocument(collectionName, docId) {
  try {
    await deleteDoc(doc(db, collectionName, docId))
    return true
  } catch (error) {
    console.error(`Error eliminando de ${collectionName}:`, error)
    return false
  }
}

export async function syncToFirebase(collectionName, items) {
  try {
    for (const item of items) {
      if (item.id) {
        await updateDocument(collectionName, item.id, item)
      } else {
        await addDocument(collectionName, item)
      }
    }
    return true
  } catch (error) {
    console.error(`Error sincronizando ${collectionName}:`, error)
    return false
  }
}
