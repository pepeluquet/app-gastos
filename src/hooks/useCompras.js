import { addDoc, collection, deleteField, doc, onSnapshot, updateDoc } from "firebase/firestore"
import { useEffect, useState } from "react"
import { esCompraMostrable } from "@/lib/compra"
import { db } from "@/lib/firebase"
import { guardarSinTrabar } from "@/lib/conexion"

function referenciaCompras(uid) {
  return collection(db, "usuarios", uid, "compras")
}

// Lee en tiempo real las compras en cuotas. Igual que useGastosFijos.
export function useCompras(uid) {
  const [compras, setCompras] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const dejarDeEscuchar = onSnapshot(
      referenciaCompras(uid),
      (resultado) => {
        const todas = resultado.docs.map((documento) => ({ id: documento.id, ...documento.data() }))
        const mostrables = todas.filter(esCompraMostrable)
        if (mostrables.length < todas.length) {
          console.warn("useCompras: se ignoraron compras mal formadas", todas.filter((c) => !esCompraMostrable(c)))
        }
        setCompras(mostrables)
        setError(null)
        setCargando(false)
      },
      (errorFirestore) => {
        console.error("useCompras:", errorFirestore.code, errorFirestore.message)
        setError("No se pudieron leer las compras en cuotas. Revisá tu conexión y recargá la página.")
        setCargando(false)
      }
    )
    return dejarDeEscuchar
  }, [uid])

  return { compras, cargando, error }
}

// "compra" es lo que devuelve prepararCompra, ya validado. Si falla, el error lo maneja la pantalla.

// Una compra nueva siempre arranca activa
export function crearCompra(uid, compra) {
  return guardarSinTrabar(addDoc(referenciaCompras(uid), { ...compra, activo: true }))
}

// updateDoc no toca "activo": editar una compra desactivada no la reactiva
// Si se sacó el reparto, se borra a propósito (igual que en editarGastoFijo)
export function editarCompra(uid, id, compra) {
  return guardarSinTrabar(updateDoc(doc(referenciaCompras(uid), id), { reparto: deleteField(), ...compra }))
}

// En vez de borrar, se desactiva: deja de sumarse a los meses nuevos y a la proyección
export function cambiarActivoCompra(uid, id, activo) {
  return guardarSinTrabar(updateDoc(doc(referenciaCompras(uid), id), { activo }))
}
