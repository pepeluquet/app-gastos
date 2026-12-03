import { GoogleAuthProvider, signInWithPopup } from "firebase/auth"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { auth } from "@/lib/firebase"

// Si la persona cierra la ventana de Google a propósito no es un error: no mostramos nada
const CODIGOS_CANCELADOS = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"]

function mensajeDeErrorLogin(codigo) {
  if (codigo === "auth/popup-blocked") {
    return "El navegador bloqueó la ventana de Google. Permití las ventanas emergentes para este sitio y probá de nuevo."
  }
  if (codigo === "auth/network-request-failed") {
    return "No hay conexión. Revisá tu internet y probá de nuevo."
  }
  return "No se pudo iniciar sesión. Probá de nuevo en un momento."
}

export function PantallaLogin() {
  const [entrando, setEntrando] = useState(false)
  const [error, setError] = useState(null)

  async function entrarConGoogle() {
    setEntrando(true)
    setError(null)
    try {
      await signInWithPopup(auth, new GoogleAuthProvider())
    } catch (errorLogin) {
      if (!CODIGOS_CANCELADOS.includes(errorLogin.code)) {
        setError(mensajeDeErrorLogin(errorLogin.code))
      }
    } finally {
      setEntrando(false)
    }
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 text-center">
      <div>
        <h1 className="text-3xl font-semibold text-primary">Gastos</h1>
        <p className="mt-2 text-muted-foreground">Planificá y controlá los gastos de cada mes.</p>
      </div>
      <Button size="lg" onClick={entrarConGoogle} disabled={entrando}>
        {entrando ? "Entrando…" : "Entrar con Google"}
      </Button>
      {error && (
        <p role="alert" className="max-w-xs text-sm text-destructive">
          {error}
        </p>
      )}
    </main>
  )
}
