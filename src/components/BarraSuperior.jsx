import { signOut } from "firebase/auth"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { auth } from "@/lib/firebase"

export function BarraSuperior({ usuario }) {
  const [error, setError] = useState(null)

  async function salir() {
    setError(null)
    try {
      await signOut(auth)
    } catch {
      setError("No se pudo cerrar la sesión. Revisá tu conexión y probá de nuevo.")
    }
  }

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <span className="font-semibold text-primary">Gastos</span>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {usuario.displayName ?? usuario.email}
          </span>
          <Button variant="outline" size="sm" onClick={salir}>
            Salir
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="px-4 pb-3 text-center text-sm text-destructive">
          {error}
        </p>
      )}
    </header>
  )
}
