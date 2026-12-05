import { collection, onSnapshot } from "firebase/firestore"
import { useEffect, useState } from "react"
import { db } from "@/lib/firebase"
import { esGastoFijoMostrable } from "@/lib/gastoFijo"

// Lee en tiempo real los gastos fijos (la "plantilla" que se copia cada mes).
// Cada gasto trae su id de Firestore, que hace falta para editarlo más adelante.
export function useGastosFijos(uid) {
  const [gastos, setGastos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const dejarDeEscuchar = onSnapshot(
      collection(db, "usuarios", uid, "plantilla"),
      (resultado) => {
        const todos = resultado.docs.map((documento) => ({ id: documento.id, ...documento.data() }))
        const mostrables = todos.filter(esGastoFijoMostrable)
        if (mostrables.length < todos.length) {
          console.warn("useGastosFijos: se ignoraron gastos mal formados", todos.filter((g) => !esGastoFijoMostrable(g)))
        }
        setGastos(mostrables)
        setError(null)
        setCargando(false)
      },
      (errorFirestore) => {
        console.error("useGastosFijos:", errorFirestore.code, errorFirestore.message)
        setError("No se pudieron leer los gastos fijos. Revisá tu conexión y recargá la página.")
        setCargando(false)
      }
    )
    return dejarDeEscuchar
  }, [uid])

  return { gastos, cargando, error }
}
