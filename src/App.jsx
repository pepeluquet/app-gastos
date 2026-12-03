import { BarraSuperior } from "@/components/BarraSuperior"
import { PantallaLogin } from "@/components/PantallaLogin"
import { PantallaMes } from "@/components/PantallaMes"
import { useUsuario } from "@/hooks/useUsuario"

function MensajeCentrado({ children, esError = false }) {
  return (
    <main className="flex min-h-svh items-center justify-center p-6 text-center">
      <p role={esError ? "alert" : undefined} className={esError ? "text-destructive" : "text-muted-foreground"}>
        {children}
      </p>
    </main>
  )
}

function App() {
  const { usuario, cargando, error } = useUsuario()

  if (cargando) return <MensajeCentrado>Cargando…</MensajeCentrado>
  if (error) return <MensajeCentrado esError>{error}</MensajeCentrado>
  if (!usuario) return <PantallaLogin />

  return (
    <>
      <BarraSuperior usuario={usuario} />
      <PantallaMes />
    </>
  )
}

export default App
