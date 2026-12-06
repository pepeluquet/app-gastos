import { useEffect, useState } from "react"

// true / false según el navegador tenga conexión, y se actualiza solo cuando cambia
export function useHayConexion() {
  const [hayConexion, setHayConexion] = useState(() => navigator.onLine)

  useEffect(() => {
    const conectado = () => setHayConexion(true)
    const desconectado = () => setHayConexion(false)
    window.addEventListener("online", conectado)
    window.addEventListener("offline", desconectado)
    return () => {
      window.removeEventListener("online", conectado)
      window.removeEventListener("offline", desconectado)
    }
  }, [])

  return hayConexion
}
