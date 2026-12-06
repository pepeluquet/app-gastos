import { initializeApp } from "firebase/app"
import { getAuth } from "firebase/auth"
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore"

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Si falta una variable, Firebase falla más tarde con errores confusos.
// Mejor avisar enseguida cuál falta y dónde completarla.
function validarConfiguracion(config) {
  const faltantes = Object.entries(config)
    .filter(([, valor]) => !valor)
    .map(([clave]) => clave)

  if (faltantes.length > 0) {
    throw new Error(
      `Falta configurar Firebase (${faltantes.join(", ")}). ` +
        "Copiá .env.example como .env.local, completalo y reiniciá npm run dev."
    )
  }
}

validarConfiguracion(firebaseConfig)

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
// Copia local de los datos (en el navegador o el celular): sin conexión se ven los últimos
// datos y los cambios quedan guardados en el dispositivo; se suben solos cuando vuelve la señal.
// "Multiple tab": funciona aunque la app esté abierta en dos pestañas a la vez.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})
