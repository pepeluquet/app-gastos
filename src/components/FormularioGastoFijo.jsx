import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  cambiarActivoGastoFijo,
  crearGastoFijo,
  editarGastoFijo,
  useGastosFijos,
} from "@/hooks/useGastosFijos"
import {
  CATEGORIAS,
  FORMULARIO_VACIO,
  MEDIOS_DE_PAGO,
  gastoAFormulario,
  nombreMedioPago,
  prepararGastoFijo,
} from "@/lib/gastoFijo"
import { cn } from "@/lib/utils"

const MENSAJE_ERROR_GUARDAR = "No se pudo guardar. Revisá tu conexión y probá de nuevo."

// El <select> del navegador, con el mismo aspecto que los Input de shadcn.
// En el celular abre el selector propio del teléfono, que es el más cómodo.
function Selector({ className, children, ...props }) {
  return (
    <select
      className={cn(
        "h-8 w-full rounded-lg border border-input bg-transparent px-2 text-base outline-none md:text-sm",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}

// Un campo con su etiqueta y, si hay, su mensaje de error debajo
function Campo({ id, etiqueta, error, className, children }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>{etiqueta}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

function EnlaceVolver() {
  return (
    <Link to="/fijos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden="true" />
      Gastos fijos
    </Link>
  )
}

function Formulario({ uid, gasto }) {
  const navigate = useNavigate()
  const editando = Boolean(gasto)
  const [valores, setValores] = useState(editando ? gastoAFormulario(gasto) : FORMULARIO_VACIO)
  const [errores, setErrores] = useState({})
  const [errorGuardar, setErrorGuardar] = useState(null)
  const [guardando, setGuardando] = useState(false)

  // Devuelve lo que necesita cada campo: su valor, cómo cambiarlo y si tiene error.
  // Al escribir se borra el error de ese campo, así el mensaje no queda viejo.
  function propsDe(campo) {
    return {
      id: campo,
      name: campo,
      value: valores[campo],
      onChange: (evento) => {
        setValores((anteriores) => ({ ...anteriores, [campo]: evento.target.value }))
        setErrores((anteriores) => ({ ...anteriores, [campo]: undefined }))
      },
      "aria-invalid": errores[campo] ? true : undefined,
      "aria-describedby": errores[campo] ? `${campo}-error` : undefined,
    }
  }

  // Corre la acción de Firestore mostrando "Guardando…" y, si sale bien, vuelve a la lista
  async function ejecutar(accion) {
    setGuardando(true)
    setErrorGuardar(null)
    try {
      await accion()
      navigate("/fijos")
    } catch {
      setErrorGuardar(MENSAJE_ERROR_GUARDAR)
      setGuardando(false)
    }
  }

  function guardar(evento) {
    evento.preventDefault()
    const resultado = prepararGastoFijo(valores)
    if (resultado.errores && Object.keys(resultado.errores).length > 0) {
      setErrores(resultado.errores)
      // Lleva el cursor al primer campo con error, así en el celular se ve qué corregir
      document.getElementById(Object.keys(resultado.errores)[0])?.focus()
      return
    }
    ejecutar(() =>
      editando ? editarGastoFijo(uid, gasto.id, resultado.gasto) : crearGastoFijo(uid, resultado.gasto)
    )
  }

  const prefijoMonto = valores.moneda === "USD" ? "US$" : "$"

  return (
    <form onSubmit={guardar} noValidate className="mt-6 rounded-lg border bg-card p-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Campo id="nombre" etiqueta="Nombre" error={errores.nombre} className="md:col-span-2">
          <Input {...propsDe("nombre")} placeholder="Ej.: Internet" autoComplete="off" maxLength={60} />
        </Campo>

        <Campo id="categoria" etiqueta="Categoría" error={errores.categoria}>
          <Selector {...propsDe("categoria")}>
            <option value="" disabled>
              Elegí una categoría
            </option>
            {CATEGORIAS.map((categoria) => (
              <option key={categoria} value={categoria}>
                {categoria}
              </option>
            ))}
          </Selector>
        </Campo>

        <Campo id="medioPago" etiqueta="Medio de pago" error={errores.medioPago}>
          <Selector {...propsDe("medioPago")}>
            <option value="" disabled>
              Elegí un medio de pago
            </option>
            {MEDIOS_DE_PAGO.map((medio) => (
              <option key={medio.id} value={medio.id}>
                {nombreMedioPago(medio.id)}
              </option>
            ))}
          </Selector>
        </Campo>

        <Campo id="moneda" etiqueta="Moneda" error={errores.moneda}>
          <Selector {...propsDe("moneda")}>
            <option value="ARS">Pesos</option>
            <option value="USD">Dólares</option>
          </Selector>
        </Campo>

        <Campo id="monto" etiqueta="Monto estimado" error={errores.monto}>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{prefijoMonto}</span>
            <Input {...propsDe("monto")} inputMode="decimal" autoComplete="off" placeholder="38.800" />
          </div>
        </Campo>

        <Campo id="diaVencimiento" etiqueta="Día de vencimiento" error={errores.diaVencimiento}>
          <Input {...propsDe("diaVencimiento")} inputMode="numeric" autoComplete="off" placeholder="10" className="w-24" />
        </Campo>
      </div>

      {errorGuardar && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {errorGuardar}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <Button type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Agregar gasto"}
        </Button>
        <Button type="button" variant="ghost" disabled={guardando} onClick={() => navigate("/fijos")}>
          Cancelar
        </Button>
      </div>

      {editando && (
        <div className="mt-6 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            {gasto.activo
              ? "Si ya no lo pagás, desactivalo: deja de copiarse a los meses nuevos, pero no se borra."
              : "Este gasto está desactivado: no se copia a los meses nuevos ni suma al total."}
          </p>
          <Button
            type="button"
            variant={gasto.activo ? "destructive" : "outline"}
            className="mt-3"
            disabled={guardando}
            onClick={() => ejecutar(() => cambiarActivoGastoFijo(uid, gasto.id, !gasto.activo))}
          >
            {gasto.activo ? "Desactivar gasto" : "Reactivar gasto"}
          </Button>
        </div>
      )}
    </form>
  )
}

// Sirve para las dos direcciones: /fijos/nuevo (sin id) y /fijos/:id (editar)
export function FormularioGastoFijo({ usuario }) {
  const { id } = useParams()
  const { gastos, cargando, error } = useGastosFijos(usuario.uid)
  const gasto = id ? gastos.find((g) => g.id === id) : null

  let contenido
  if (!id) {
    contenido = <Formulario uid={usuario.uid} gasto={null} />
  } else if (cargando) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
  } else if (error) {
    contenido = (
      <p role="alert" className="mt-6 text-sm text-destructive">
        {error}
      </p>
    )
  } else if (!gasto) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Ese gasto no existe. Volvé a la lista y elegí otro.</p>
  } else {
    // key: si cambia el gasto, el formulario arranca de cero con sus datos
    contenido = <Formulario key={gasto.id} uid={usuario.uid} gasto={gasto} />
  }

  return (
    <div>
      <EnlaceVolver />
      <h1 className="mt-2 text-2xl font-semibold">{id ? "Editar gasto fijo" : "Nuevo gasto fijo"}</h1>
      {contenido}
    </div>
  )
}
