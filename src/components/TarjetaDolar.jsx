import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useConfig } from "@/hooks/useConfig"
import { prepararDolarTarjeta } from "@/lib/config"
import { traerDolarOficial } from "@/lib/cotizacion"
import { formatearPesos } from "@/lib/dinero"
import { formatearFecha } from "@/lib/inversiones"

// Muestra el dólar de tarjeta y deja editarlo. "Traer el de hoy" completa el formulario con el dólar
// oficial de venta (dolarapi.com); se guarda recién al tocar "Guardar". Si todavía no hay valor guardado,
// abre directamente el formulario para cargarlo.
export function TarjetaDolar({ uid }) {
  const { config, cargando, error: errorLectura, guardarDolarTarjeta } = useConfig(uid)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState("")
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [trayendo, setTrayendo] = useState(false)
  const [aviso, setAviso] = useState(null) // de dónde salió el valor traído

  const dolarTarjeta = config?.dolarTarjeta ?? null
  const mostrarFormulario = editando || (!cargando && !errorLectura && dolarTarjeta === null)

  function empezarAEditar() {
    // Arranca con el valor actual escrito como lo ve el usuario: 152500 → "1.525,00"
    setTexto(dolarTarjeta === null ? "" : formatearPesos(dolarTarjeta).replace("$ ", ""))
    setError(null)
    setAviso(null)
    setEditando(true)
  }

  function cancelar() {
    setEditando(false)
    setError(null)
    setAviso(null)
  }

  async function traerDeHoy() {
    setTrayendo(true)
    setError(null)
    try {
      const { centavos, fecha } = await traerDolarOficial()
      setTexto(formatearPesos(centavos).replace("$ ", ""))
      setAviso(`Dólar oficial de venta${fecha ? ` del ${formatearFecha(fecha)}` : ""}. Revisalo y tocá Guardar.`)
    } catch (errorTraer) {
      console.error("traerDolarOficial:", errorTraer)
      setAviso(null)
      setError("No se pudo traer la cotización. Revisá tu conexión o escribila a mano.")
    } finally {
      setEditando(true)
      setTrayendo(false)
    }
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
      setAviso(null)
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
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={traerDeHoy} disabled={trayendo}>
              {trayendo ? "Trayendo…" : "Traer el de hoy"}
            </Button>
            <Button variant="outline" onClick={empezarAEditar}>
              Editar
            </Button>
          </div>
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
            <Button type="button" variant="outline" onClick={traerDeHoy} disabled={guardando || trayendo}>
              {trayendo ? "Trayendo…" : "Traer el de hoy"}
            </Button>
            {/* Solo se puede cancelar si ya había un valor: si no, no hay nada a qué volver */}
            {dolarTarjeta !== null && (
              <Button type="button" variant="ghost" onClick={cancelar} disabled={guardando}>
                Cancelar
              </Button>
            )}
          </div>
          {aviso && !error && <p className="mt-2 text-sm text-muted-foreground">{aviso}</p>}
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
