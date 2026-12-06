import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore"
import { useEffect, useState } from "react"
import { guardarSinTrabar } from "@/lib/conexion"
import { db } from "@/lib/firebase"
import { esInversionMostrable } from "@/lib/inversiones"

function referenciaInversiones(uid) {
  return collection(db, "usuarios", uid, "inversiones")
}

// Lee en tiempo real las cargas de FIMA y Cocos. Igual que useCompras.
export function useInversiones(uid) {
  const [inversiones, setInversiones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const dejarDeEscuchar = onSnapshot(
      referenciaInversiones(uid),
      (resultado) => {
        const todas = resultado.docs.map((documento) => ({ id: documento.id, ...documento.data() }))
        const mostrables = todas.filter(esInversionMostrable)
        if (mostrables.length < todas.length) {
          console.warn("useInversiones: se ignoraron cargas mal formadas", todas.filter((i) => !esInversionMostrable(i)))
        }
        setInversiones(mostrables)
        setError(null)
        setCargando(false)
      },
      (errorFirestore) => {
        console.error("useInversiones:", errorFirestore.code, errorFirestore.message)
        setError("No se pudieron leer las inversiones. Revisá tu conexión y recargá la página.")
        setCargando(false)
      }
    )
    return dejarDeEscuchar
  }, [uid])

  return { inversiones, cargando, error }
}

// "inversion" es lo que devuelve prepararInversion, ya validado. Si falla, el error lo maneja la pantalla.
export function crearInversion(uid, inversion) {
  return guardarSinTrabar(addDoc(referenciaInversiones(uid), inversion))
}

export function editarInversion(uid, id, inversion) {
  return guardarSinTrabar(updateDoc(doc(referenciaInversiones(uid), id), inversion))
}

// Una carga mal hecha se borra del todo (no es un gasto que haya que conservar)
export function borrarInversion(uid, id) {
  return guardarSinTrabar(deleteDoc(doc(referenciaInversiones(uid), id)))
}
