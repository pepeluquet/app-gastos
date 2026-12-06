import { addDoc, collection, doc, onSnapshot, updateDoc } from "firebase/firestore"
import { useEffect, useState } from "react"
import { esCobroMostrable } from "@/lib/cobroFijo"
import { db } from "@/lib/firebase"
import { guardarSinTrabar } from "@/lib/conexion"

function referenciaCobros(uid) {
  return collection(db, "usuarios", uid, "cobrosFijos")
}

// Lee en tiempo real los cobros fijos (ej. el alquiler de Mauri). Igual que useGastosFijos.
export function useCobrosFijos(uid) {
  const [cobros, setCobros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const dejarDeEscuchar = onSnapshot(
      referenciaCobros(uid),
      (resultado) => {
        const todos = resultado.docs.map((documento) => ({ id: documento.id, ...documento.data() }))
        setCobros(todos.filter((cobro) => esCobroMostrable(cobro) && typeof cobro.activo === "boolean"))
        setError(null)
        setCargando(false)
      },
      (errorFirestore) => {
        console.error("useCobrosFijos:", errorFirestore.code, errorFirestore.message)
        setError("No se pudieron leer los cobros fijos. Revisá tu conexión y recargá la página.")
        setCargando(false)
      }
    )
    return dejarDeEscuchar
  }, [uid])

  return { cobros, cargando, error }
}

// "cobro" es lo que devuelve prepararCobroFijo, ya validado. Uno nuevo arranca activo.
export function crearCobroFijo(uid, cobro) {
  return guardarSinTrabar(addDoc(referenciaCobros(uid), { ...cobro, activo: true }))
}

export function editarCobroFijo(uid, id, cobro) {
  return guardarSinTrabar(updateDoc(doc(referenciaCobros(uid), id), cobro))
}

// En vez de borrar, se desactiva: deja de copiarse a los meses nuevos
export function cambiarActivoCobroFijo(uid, id, activo) {
  return guardarSinTrabar(updateDoc(doc(referenciaCobros(uid), id), { activo }))
}
