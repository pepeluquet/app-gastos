import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useConfig } from "@/hooks/useConfig"
import { prepararDolarTarjeta } from "@/lib/config"
import { formatearPesos } from "@/lib/dinero"

// Muestra el dólar de tarjeta y deja editarlo. Si todavía no hay valor guardado,
// abre directamente el formulario para cargarlo.
export function TarjetaDolar({ uid }) {
  const { config, cargando, error: errorLectura, guardarDolarTarjeta } = useConfig(uid)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState("")
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const dolarTarjeta = config?.dolarTarjeta ?? null
  const mostrarFormulario = editando || (!cargando && !errorLectura && dolarTarjeta === null)

  function empezarAEditar() {
    // Arranca con el valor actual escrito como lo ve el usuario: 152500 → "1.525,00"
    setTexto(dolarTarjeta === null ? "" : formatearPesos(dolarTarjeta).replace("$ ", ""))
    setError(null)
    setEditando(true)
  }

  function cancelar() {
    setEditando(false)
    setError(null)
  }

  async function guardar(evento) {
    evento.preventDefault() // sin esto, el formulario recargaría la página
    const { centavos, error: errorValidacion } = prepararDolarTarjeta(texto)
    if (errorValidacion) {
      setError(errorValidacion)
      return
    }

    setGuardando(true)
    setError(null)
    try {
      await guardarDolarTarjeta(centavos)
      setEditando(false)
      setTexto("")
    } catch {
      setError("No se pudo guardar. Revisá tu conexión y probá de nuevo.")
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className="mt-6 rounded-lg border bg-card p-4">
      {cargando && <p className="text-sm text-muted-foreground">Cargando dólar de tarjeta…</p>}

      {errorLectura && (
        <p role="alert" className="text-sm text-destructive">
          {errorLectura}
        </p>
      )}

      {!cargando && !errorLectura && !mostrarFormulario && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Dólar de tarjeta</p>
            <p className="text-xl font-semibold">{formatearPesos(dolarTarjeta)}</p>
          </div>
          <Button variant="outline" onClick={empezarAEditar}>
            Editar
          </Button>
        </div>
      )}

      {mostrarFormulario && (
        <form onSubmit={guardar} noValidate>
          <Label htmlFor="dolar-tarjeta">Dólar de tarjeta</Label>
          {dolarTarjeta === null && (
            <p className="mt-1 text-sm text-muted-foreground">
              Cargalo para poder pasar a pesos los gastos en dólares.
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-start gap-2">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">$</span>
              <Input
                id="dolar-tarjeta"
                inputMode="decimal"
                autoComplete="off"
                placeholder="1.525"
                value={texto}
                onChange={(evento) => setTexto(evento.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "dolar-tarjeta-error" : undefined}
                className="w-36"
                autoFocus
              />
            </div>
            <Button type="submit" disabled={guardando}>
              {guardando ? "Guardando…" : "Guardar"}
            </Button>
            {/* Solo se puede cancelar si ya había un valor: si no, no hay nada a qué volver */}
            {dolarTarjeta !== null && (
              <Button type="button" variant="ghost" onClick={cancelar} disabled={guardando}>
                Cancelar
              </Button>
            )}
          </div>
          {error && (
            <p id="dolar-tarjeta-error" role="alert" className="mt-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  )
}
