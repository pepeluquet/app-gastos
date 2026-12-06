import { WifiOff } from "lucide-react"
import { useHayConexion } from "@/hooks/useHayConexion"

// Franja arriba de todo mientras no hay señal: los cambios se guardan igual y se suben después
export function AvisoSinConexion() {
  const hayConexion = useHayConexion()
  if (hayConexion) return null
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-sm text-amber-900">
      <WifiOff aria-hidden="true" className="size-4 shrink-0" />
      <span>Sin conexión. Lo que cambies se guarda en este dispositivo y se sube cuando vuelva la señal.</span>
    </div>
  )
}
