import { useState } from "react"
import { Link } from "react-router"
import { Selector } from "@/components/CamposFormulario"
import { CalculadoraAldana } from "@/components/mes/CalculadoraAldana"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { actualizarItem, actualizarVariosItems, deshacerPagoConTarjeta, guardarDiaResumen, pagarConTarjeta } from "@/hooks/useMes"
import {
  cambiosAlDeshacerPago,
  cambiosAlCambiarMedio,
  cambiosAlDeshacerPagoResumen,
  cambiosAlPagar,
  cambiosAlPagarResumen,
  mediosPosibles,
  prepararDiaResumen,
  prepararMontoReal,
  textoInicialDelMonto,
} from "@/lib/accionesMes"
import { esPagoDeAldana } from "@/lib/aguinaldo"
import { centavosATexto, formatearDolares, formatearPesos } from "@/lib/dinero"
import { nombreMes } from "@/lib/fechas"
import { nombreCortoMedioPago } from "@/lib/gastoFijo"
import { perfilDe } from "@/lib/perfiles"
import { esGastoSuelto } from "@/lib/gastoSuelto"
import { cambiosAlPagarConTarjeta, mesDelResumen, puedePagarseConTarjeta, tarjetasParaPagar } from "@/lib/pagoConTarjeta"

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
// Los gastos de tarjeta se pagan con su resumen: ahí conPago es false. Lo que paga Ina (deIna)
// no se marca pagado ni cambia de medio: lo paga con su tarjeta. Solo se corrige el monto.
// Los gastos de la plantilla pueden cambiar de medio de pago solo en este mes.
// Los gastos sueltos (agregados a mano) además se pueden editar o borrar en su formulario.
// El pago de Aldana además trae arriba la calculadora de horas (CalculadoraAldana.jsx).
export function AccionesGasto({ deIna = false, ...props }) {
  const { mesId, item } = props
  return (
    <>
      {!deIna && perfilDe(props.uid).aldana && esPagoDeAldana(item) && item.moneda === "ARS" && (
        <CalculadoraAldana {...props} />
      )}
      <AccionesDelMonto {...props} conPago={deIna ? false : props.conPago} ignorarPagado={deIna} />
      {!deIna && !esGastoSuelto(item) && mediosPosibles(item, perfilDe(props.uid)).length > 0 && <CambiarMedio {...props} />}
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

function AccionesDelMonto({ uid, mesId, item, conPago = true, ignorarPagado = false }) {
  const [texto, setTexto] = useState(() => textoInicialDelMonto(item))
  const { guardando, error, setError, guardar } = useGuardado()
  const idCampo = `monto-real-${item.id}`
  const formatear = item.moneda === "USD" ? formatearDolares : formatearPesos

  // Pagado con tarjeta: va al resumen del mes siguiente. Deshacer lo saca de ahí también.
  if (item.pagado && item.conTarjeta && !ignorarPagado) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-muted-foreground">
          {item.medioPago === item.conTarjeta ? "Comprado" : "Pagado"} con {nombreCortoMedioPago(item.conTarjeta)}:{" "}
          {formatear(item.montoReal ?? item.montoEstimado)}. Va al resumen de {nombreMes(mesDelResumen(mesId))}.
        </p>
        {/* Una compra con tarjeta (no un gasto de cuenta) se cambia desde "Editar o borrar este gasto" */}
        {conPago && item.medioPago !== item.conTarjeta && (
          <Button
            variant="outline"
            size="sm"
            disabled={guardando}
            onClick={() => guardar(() => deshacerPagoConTarjeta(uid, mesId, item))}
          >
            {guardando ? "Guardando…" : "Deshacer pago"}
          </Button>
        )}
        <MensajeError error={error} />
      </div>
    )
  }

  if (item.pagado && !ignorarPagado) {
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

  // Pagar con tarjeta usa lo escrito, igual que "Marcar pagado"
  function pagarConLaTarjeta(tarjeta) {
    const centavos = leerMonto()
    if (centavos === undefined) return
    const cambios = cambiosAlPagarConTarjeta(item, tarjeta, centavos)
    if (cambios) guardar(() => pagarConTarjeta(uid, mesId, item, cambios))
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
        Estimado: {formatear(item.montoEstimado)}. Si está bien, tocá Guardar. Borralo para volver a Estimado.
      </p>
      {conPago && puedePagarseConTarjeta(item) && (
        <div className="mt-3">
          <p className="text-sm">¿Lo pagaste con tarjeta? Pasa al resumen de {nombreMes(mesDelResumen(mesId))}:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {tarjetasParaPagar(perfilDe(uid)).map((tarjeta) => (
              <Button
                key={tarjeta.id}
                type="button"
                variant="outline"
                size="sm"
                disabled={guardando}
                onClick={() => pagarConLaTarjeta(tarjeta.id)}
              >
                Pagué con {tarjeta.corto}
              </Button>
            ))}
          </div>
        </div>
      )}
      <MensajeError id={`${idCampo}-error`} error={error} />
    </form>
  )
}

// Con qué se pagó este gasto este mes. Al elegir otro se guarda solo, y el gasto se muda
// (ej. de un vencimiento suelto al resumen de la tarjeta).
function CambiarMedio({ uid, mesId, item }) {
  const { guardando, error, guardar } = useGuardado()
  const idCampo = `medio-${item.id}`

  function cambiar(evento) {
    const cambios = cambiosAlCambiarMedio(item, evento.target.value, perfilDe(uid))
    if (cambios) guardar(() => actualizarItem(uid, mesId, item.id, cambios))
  }

  return (
    <div className="mt-3">
      <Label htmlFor={idCampo}>Medio de pago de este mes</Label>
      <Selector id={idCampo} value={item.medioPago} onChange={cambiar} disabled={guardando} className="mt-2 w-56">
        {mediosPosibles(item, perfilDe(uid)).map((medio) => (
          <option key={medio.id} value={medio.id}>
            {medio.corto}
          </option>
        ))}
      </Selector>
      <p className="mt-1 text-xs text-muted-foreground">El gasto fijo no cambia: el mes que viene vuelve al de siempre.</p>
      <MensajeError error={error} />
    </div>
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
