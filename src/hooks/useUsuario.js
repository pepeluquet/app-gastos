import { onAuthStateChanged } from "firebase/auth"
import { useEffect, useState } from "react"
import { auth } from "@/lib/firebase"

// Devuelve quién está logueado. Al abrir la app, Firebase tarda un momento en
// saber si había una sesión guardada: mientras tanto "cargando" es true, así no
// mostramos el login por un instante a alguien que ya había entrado.
export function useUsuario() {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const dejarDeEscuchar = onAuthStateChanged(
      auth,
      (usuarioActual) => {
        setUsuario(usuarioActual)
        setCargando(false)
      },
      () => {
        setError("No se pudo verificar tu sesión. Revisá tu conexión y recargá la página.")
        setCargando(false)
      }
    )
    // Al desmontar el componente dejamos de escuchar, si no quedaría escuchando para siempre
    return dejarDeEscuchar
  }, [])

  return { usuario, cargando, error }
}
