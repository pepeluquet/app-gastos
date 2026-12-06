import { addDoc, collection, deleteField, doc, onSnapshot, updateDoc } from "firebase/firestore"
import { useEffect, useState } from "react"
import { db } from "@/lib/firebase"
import { esGastoFijoMostrable } from "@/lib/gastoFijo"
import { guardarSinTrabar } from "@/lib/conexion"

function referenciaPlantilla(uid) {
  return collection(db, "usuarios", uid, "plantilla")
}

// Lee en tiempo real los gastos fijos (la "plantilla" que se copia cada mes).
// Cada gasto trae su id de Firestore, que hace falta para editarlo.
export function useGastosFijos(uid) {
  const [gastos, setGastos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const dejarDeEscuchar = onSnapshot(
      referenciaPlantilla(uid),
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

// Las tres funciones de abajo devuelven la promesa de Firestore: si falla
// (sin conexión o rechazado por las reglas), el error lo maneja la pantalla.
// "gasto" es lo que devuelve prepararGastoFijo, ya validado.

// Un gasto nuevo siempre arranca activo
export function crearGastoFijo(uid, gasto) {
  return guardarSinTrabar(addDoc(referenciaPlantilla(uid), { ...gasto, activo: true }))
}

// updateDoc cambia solo los campos que mandamos: "activo" queda como estaba,
// así editar un gasto desactivado no lo reactiva por accidente.
// Por lo mismo, si se sacó la casa o el reparto hay que borrarlos a propósito (deleteField):
// si no, quedarían los de antes.
export function editarGastoFijo(uid, id, gasto) {
  return guardarSinTrabar(
    updateDoc(doc(referenciaPlantilla(uid), id), {
      casa: deleteField(),
      reparto: deleteField(),
      ...gasto,
    })
  )
}

// En vez de borrar, se desactiva: deja de copiarse a los meses nuevos
// pero no se pierde, y se puede volver a activar
export function cambiarActivoGastoFijo(uid, id, activo) {
  return guardarSinTrabar(updateDoc(doc(referenciaPlantilla(uid), id), { activo }))
}
