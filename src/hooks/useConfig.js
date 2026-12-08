import { doc, onSnapshot, setDoc } from "firebase/firestore"
import { useCallback, useEffect, useState } from "react"
import { db } from "@/lib/firebase"
import { guardarSinTrabar } from "@/lib/conexion"

// La configuración vive en un único documento: usuarios/{uid}/config/general.
function referenciaConfig(uid) {
  return doc(db, "usuarios", uid, "config", "general")
}

// Lee la configuración en tiempo real: si cambia (por ejemplo desde el celular),
// esta pantalla se actualiza sola. "config" es null si todavía no se guardó nada.
export function useConfig(uid) {
  const [config, setConfig] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const dejarDeEscuchar = onSnapshot(
      referenciaConfig(uid),
      (documento) => {
        setConfig(documento.exists() ? documento.data() : null)
        setError(null)
        setCargando(false)
      },
      (errorFirestore) => {
        // El detalle técnico va a la consola del navegador (F12), para poder diagnosticar
        console.error("useConfig:", errorFirestore.code, errorFirestore.message)
        setError("No se pudo leer la configuración. Revisá tu conexión y recargá la página.")
        setCargando(false)
      }
    )
    return dejarDeEscuchar
  }, [uid])

  // merge: true cambia solo los campos que mandamos y deja los demás como están,
  // así cuando la configuración tenga más datos, guardar el dólar no los borra.
  // Si falla (sin conexión o rechazado por las reglas), el error lo maneja quien llama.
  const guardarDolarTarjeta = useCallback(
    (centavos) => guardarSinTrabar(setDoc(referenciaConfig(uid), { dolarTarjeta: centavos }, { merge: true })),
    [uid]
  )

  // El valor de la hora de Aldana: se actualiza al usar la calculadora con un valor nuevo
  const guardarValorHoraAldana = useCallback(
    (centavos) => guardarSinTrabar(setDoc(referenciaConfig(uid), { valorHoraAldana: centavos }, { merge: true })),
    [uid]
  )

  return { config, cargando, error, guardarDolarTarjeta, guardarValorHoraAldana }
}
