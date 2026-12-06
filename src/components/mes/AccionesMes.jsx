import { useState } from "react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { actualizarItem, actualizarVariosItems, guardarDiaResumen } from "@/hooks/useMes"
import {
  cambiosAlDeshacerPago,
  cambiosAlDeshacerPagoResumen,
  cambiosAlPagar,
  cambiosAlPagarResumen,
  prepararDiaResumen,
  prepararMontoReal,
} from "@/lib/accionesMes"
import { centavosATexto, formatearDolares, formatearPesos } from "@/lib/dinero"
import { esGastoSuelto } from "@/lib/gastoSuelto"

const ERROR_AL_GUARDAR = "No se pudo guardar. Revisá tu conexión y probá de nuevo."

// Maneja "Guardando…" y el mensaje de error de una acción que escribe en Firestore
function useGuardado() {
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  async function guardar(escribir) {
    setGuardando(true)
    setError(null)
    try {
      await escribir()
    } catch (errorFirestore) {
      console.error("Guardar:", errorFirestore.code, errorFirestore.message)
      setError(ERROR_AL_GUARDAR)
    } finally {
      setGuardando(false)
    }
  }

  return { guardando, error, setError, guardar }
}

function MensajeError({ id, error }) {
  if (!error) return null
  return (
    <p id={id} role="alert" className="mt-2 text-sm text-destructive">
      {error}
    </p>
  )
}

// Acciones de un gasto: cargar el monto real y, si se paga suelto (cuenta), marcarlo pagado.
// Los gastos de tarjeta se pagan con su resumen: ahí conPago es false.
// Los gastos sueltos (agregados a mano) además se pueden editar o borrar en su formulario.
export function AccionesGasto(props) {
  const { mesId, item } = props
  return (
    <>
      <AccionesDelMonto {...props} />
      {esGastoSuelto(item) && (
        <Link
          to={`/mes/${mesId}/gasto/${item.id}`}
          className="mt-3 inline-block text-sm text-primary underline-offset-4 hover:underline"
        >
          Editar o borrar este gasto
        </Link>
      )}
    </>
  )
}

function AccionesDelMonto({ uid, mesId, item, conPago = true }) {
  const [texto, setTexto] = useState(item.montoReal === null ? "" : centavosATexto(item.montoReal))
  const { guardando, error, setError, guardar } = useGuardado()
  const idCampo = `monto-real-${item.id}`
  const formatear = item.moneda === "USD" ? formatearDolares : formatearPesos

  if (item.pagado) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-muted-foreground">Pagado: {formatear(item.montoReal ?? item.montoEstimado)}</p>
        {conPago && (
          <Button
            variant="outline"
            size="sm"
            disabled={guardando}
            onClick={() => guardar(() => actualizarItem(uid, mesId, item.id, cambiosAlDeshacerPago()))}
          >
            {guardando ? "Guardando…" : "Deshacer pago"}
          </Button>
        )}
        <MensajeError error={error} />
      </div>
    )
  }

  // Lee lo escrito; si no sirve, muestra el error y devuelve undefined
  function leerMonto() {
    const { centavos, error: errorValidacion } = prepararMontoReal(texto)
    if (errorValidacion) {
      setError(errorValidacion)
      return undefined
    }
    return centavos
  }

  function guardarMonto(evento) {
    evento.preventDefault() // sin esto, el formulario recargaría la página
    const centavos = leerMonto()
    if (centavos === undefined) return
    guardar(() => actualizarItem(uid, mesId, item.id, { montoReal: centavos }))
  }

  // Pagar usa lo que esté escrito (si está vacío, el estimado), así no hace falta guardar antes
  function pagar() {
    const centavos = leerMonto()
    if (centavos === undefined) return
    guardar(() => actualizarItem(uid, mesId, item.id, cambiosAlPagar({ ...item, montoReal: centavos })))
  }

  return (
    <form onSubmit={guardarMonto} noValidate>
      <Label htmlFor={idCampo}>Monto real</Label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground">{item.moneda === "USD" ? "US$" : "$"}</span>
        <Input
          id={idCampo}
          inputMode="decimal"
          autoComplete="off"
          placeholder={centavosATexto(item.montoEstimado)}
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${idCampo}-error` : undefined}
          className="w-32"
        />
        <Button type="submit" variant="outline" size="sm" disabled={guardando}>
          Guardar monto
        </Button>
        {conPago && (
          <Button type="button" size="sm" disabled={guardando} onClick={pagar}>
            {guardando ? "Guardando…" : "Marcar pagado"}
          </Button>
        )}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Estimado: {formatear(item.montoEstimado)}. Vacío vuelve a Estimado.
      </p>
      <MensajeError id={`${idCampo}-error`} error={error} />
    </form>
  )
}

// Acciones de un resumen de tarjeta: el día en que vence y pagarlo entero
export function AccionesResumen({ uid, mesId, vencimiento }) {
  const [textoDia, setTextoDia] = useState(vencimiento.dia === null ? "" : String(vencimiento.dia))
  const dia = useGuardado()
  const pago = useGuardado()
  const idCampo = `dia-${vencimiento.medioPago}`
  const pagado = vencimiento.estado === "pagado"

  function guardarDia(evento) {
    evento.preventDefault()
    const { dia: nuevoDia, error } = prepararDiaResumen(textoDia)
    if (error) {
      dia.setError(error)
      return
    }
    dia.guardar(() => guardarDiaResumen(uid, mesId, vencimiento.medioPago, nuevoDia))
  }

  function pagarOdeshacer() {
    const cambios = pagado
      ? cambiosAlDeshacerPagoResumen(vencimiento.items)
      : cambiosAlPagarResumen(vencimiento.items)
    pago.guardar(() => actualizarVariosItems(uid, mesId, cambios))
  }

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <form onSubmit={guardarDia} noValidate>
        <Label htmlFor={idCampo}>Vence el día</Label>
        <div className="mt-2 flex items-center gap-2">
          <Input
            id={idCampo}
            inputMode="numeric"
            autoComplete="off"
            placeholder="8"
            value={textoDia}
            onChange={(evento) => setTextoDia(evento.target.value)}
            aria-invalid={dia.error ? true : undefined}
            aria-describedby={dia.error ? `${idCampo}-error` : undefined}
            className="w-16"
          />
          <Button type="submit" variant="outline" size="sm" disabled={dia.guardando}>
            {dia.guardando ? "Guardando…" : "Guardar día"}
          </Button>
        </div>
        <MensajeError id={`${idCampo}-error`} error={dia.error} />
      </form>

      <div className="self-end">
        <Button size="sm" variant={pagado ? "outline" : "default"} disabled={pago.guardando} onClick={pagarOdeshacer}>
          {pago.guardando ? "Guardando…" : pagado ? "Deshacer pago" : "Pagar resumen"}
        </Button>
        <MensajeError error={pago.error} />
      </div>
    </div>
  )
}
