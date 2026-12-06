import { Plus } from "lucide-react"
import { useState } from "react"
import { Campo, Selector } from "@/components/CamposFormulario"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cambiarActivoCobroFijo, crearCobroFijo, editarCobroFijo, useCobrosFijos } from "@/hooks/useCobrosFijos"
import { cobroAFormulario, FORMULARIO_COBRO_VACIO, PERSONAS_A_COBRAR, prepararCobroFijo } from "@/lib/cobroFijo"
import { formatearPesos } from "@/lib/dinero"
import { nombrePersona } from "@/lib/repartoFormulario"
import { cn } from "@/lib/utils"

const MENSAJE_ERROR_GUARDAR = "No se pudo guardar. Revisá tu conexión y probá de nuevo."

// Formulario chico para agregar o editar un cobro (cobro = null es uno nuevo)
function FormularioCobro({ uid, cobro, onListo }) {
  const [valores, setValores] = useState(cobro ? cobroAFormulario(cobro) : FORMULARIO_COBRO_VACIO)
  const [errores, setErrores] = useState({})
  const [errorGuardar, setErrorGuardar] = useState(null)
  const [guardando, setGuardando] = useState(false)
  // Los ids llevan el del cobro: así no se repiten si hay dos formularios en la pantalla
  const prefijo = cobro ? `cobro-${cobro.id}` : "cobro-nuevo"

  function propsDe(campo) {
    const id = `${prefijo}-${campo}`
    return {
      id,
      value: valores[campo],
      onChange: (evento) => {
        setValores((anteriores) => ({ ...anteriores, [campo]: evento.target.value }))
        setErrores((anteriores) => ({ ...anteriores, [campo]: undefined }))
      },
      "aria-invalid": errores[campo] ? true : undefined,
      "aria-describedby": errores[campo] ? `${id}-error` : undefined,
    }
  }

  async function ejecutar(accion) {
    setGuardando(true)
    setErrorGuardar(null)
    try {
      await accion()
      onListo()
    } catch {
      setErrorGuardar(MENSAJE_ERROR_GUARDAR)
      setGuardando(false)
    }
  }

  function guardar(evento) {
    evento.preventDefault()
    const resultado = prepararCobroFijo(valores)
    if (Object.keys(resultado.errores).length > 0) {
      setErrores(resultado.errores)
      return
    }
    ejecutar(() => (cobro ? editarCobroFijo(uid, cobro.id, resultado.cobro) : crearCobroFijo(uid, resultado.cobro)))
  }

  return (
    <form onSubmit={guardar} noValidate className="p-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Campo id={`${prefijo}-nombre`} etiqueta="Qué se cobra" error={errores.nombre}>
          <Input {...propsDe("nombre")} placeholder="Ej.: Alquiler Sauco" autoComplete="off" maxLength={60} autoFocus />
        </Campo>
        <Campo id={`${prefijo}-persona`} etiqueta="A quién" error={errores.persona}>
          <Selector {...propsDe("persona")}>
            {PERSONAS_A_COBRAR.map(({ id, nombre }) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo id={`${prefijo}-monto`} etiqueta="Monto por mes" error={errores.monto}>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">$</span>
            <Input {...propsDe("monto")} inputMode="decimal" autoComplete="off" placeholder="500.000" />
          </div>
        </Campo>
      </div>
      {errorGuardar && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {errorGuardar}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : cobro ? "Guardar cambios" : "Agregar cobro"}
        </Button>
        <Button type="button" variant="ghost" disabled={guardando} onClick={onListo}>
          Cancelar
        </Button>
        {cobro && (
          <Button
            type="button"
            variant="outline"
            className="ml-auto"
            disabled={guardando}
            onClick={() => ejecutar(() => cambiarActivoCobroFijo(uid, cobro.id, !cobro.activo))}
          >
            {cobro.activo ? "Desactivar" : "Reactivar"}
          </Button>
        )}
      </div>
    </form>
  )
}

// Los cobros de todos los meses (el alquiler de Mauri). Se copian al mes al prepararlo.
export function TarjetaCobros({ uid }) {
  const { cobros, cargando, error } = useCobrosFijos(uid)
  // Qué se está editando: el id de un cobro, "nuevo" o null (nada)
  const [editando, setEditando] = useState(null)
  const ordenados = [...cobros].sort((a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre, "es"))

  return (
    <section className="mt-6 rounded-lg border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="font-semibold">Cobros fijos</h2>
          <p className="text-sm text-muted-foreground">Lo que te pagan todos los meses. Se suma al preparar el mes.</p>
        </div>
        {editando === null && !cargando && !error && (
          <Button variant="outline" onClick={() => setEditando("nuevo")}>
            <Plus aria-hidden="true" />
            Agregar cobro
          </Button>
        )}
      </div>

      {cargando && <p className="px-4 pb-4 text-sm text-muted-foreground">Cargando cobros…</p>}
      {error && (
        <p role="alert" className="px-4 pb-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <ul className="divide-y border-t empty:hidden">
        {ordenados.map((cobro) =>
          editando === cobro.id ? (
            <li key={cobro.id}>
              <FormularioCobro uid={uid} cobro={cobro} onListo={() => setEditando(null)} />
            </li>
          ) : (
            <li key={cobro.id}>
              <button
                type="button"
                onClick={() => setEditando(cobro.id)}
                disabled={editando !== null}
                className={cn(
                  "flex w-full justify-between gap-3 p-4 text-left hover:bg-muted/50 disabled:hover:bg-transparent",
                  !cobro.activo && "opacity-60"
                )}
              >
                <span className="min-w-0">
                  <span className="block font-medium">
                    {cobro.nombre}
                    {!cobro.activo && (
                      <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">Desactivado</span>
                    )}
                  </span>
                  <span className="block text-sm text-muted-foreground">Lo paga {nombrePersona(cobro.persona)}</span>
                </span>
                <span className="shrink-0 font-medium whitespace-nowrap tabular-nums">{formatearPesos(cobro.monto)}</span>
              </button>
            </li>
          )
        )}
        {editando === "nuevo" && (
          <li>
            <FormularioCobro uid={uid} cobro={null} onListo={() => setEditando(null)} />
          </li>
        )}
      </ul>
    </section>
  )
}
