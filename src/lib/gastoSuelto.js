import { centavosATexto } from "@/lib/dinero"
import { FORMULARIO_VACIO, gastoAFormulario, prepararGastoFijo } from "@/lib/gastoFijo"
import { esTarjeta } from "@/lib/mes"

// Un gasto suelto: se agrega a mano a un mes y no viene de la plantilla ni de una compra
// (ej. un regalo compartido con Mauri). Se guarda como un item más del mes, con origen "manual".
// Los campos son los mismos que los de un gasto fijo, así que se validan con prepararGastoFijo.
// La diferencia: el monto ya es el real (es un gasto que ya pasó o ya se sabe cuánto es)
// y se puede marcar como pagado al cargarlo (salvo con tarjeta: se paga con su resumen).
//
// Con tarjeta, "resumen" dice en qué resumen entra:
//   "siguiente" (lo normal): una compra de hoy se paga con el resumen del mes que viene. Se guarda con
//     conTarjeta (ver pagoConTarjeta.js): no suma en este mes y entra sola al resumen del siguiente;
//   "este": entra al resumen de este mes (ej. algo que se cargó tarde y ya vino en el resumen).
// Solo si lo pago yo: lo que paga otra persona no entra en mis resúmenes.

export const FORMULARIO_SUELTO_VACIO = { ...FORMULARIO_VACIO, pagado: true, resumen: "siguiente" }

// Recibe los textos del formulario y devuelve { item, errores } (item null si hay errores)
export function prepararGastoSuelto(formulario) {
  const { gasto, errores } = prepararGastoFijo(formulario)
  if (!gasto) return { item: null, errores }

  const { diaVencimiento, montoEstimado, ...resto } = gasto
  const base = { origen: "manual", ...resto, montoEstimado, montoReal: montoEstimado, vence: diaVencimiento }
  const loPagoYo = (gasto.pagaQuien ?? "yo") === "yo"

  if (esTarjeta(gasto.medioPago)) {
    // Compra con tarjeta para el resumen del mes que viene: queda hecha (pagada) con conTarjeta
    if (formulario.resumen !== "este" && loPagoYo) {
      return { item: { ...base, pagado: true, conTarjeta: gasto.medioPago }, errores: {} }
    }
    return { item: { ...base, pagado: false }, errores: {} }
  }
  // Un gasto de cuenta que ya se había pagado con tarjeta (botón "Pagué con…") lo sigue estando
  if (formulario.conTarjeta && formulario.pagado && loPagoYo) {
    return { item: { ...base, pagado: true, conTarjeta: formulario.conTarjeta }, errores: {} }
  }
  return { item: { ...base, pagado: Boolean(formulario.pagado) }, errores: {} }
}

// Lo inverso: un gasto suelto guardado → los textos del formulario, para editarlo.
// Si después se le cargó otro monto real desde el mes, se muestra ese.
export function itemAFormulario(item) {
  return {
    ...gastoAFormulario({ ...item, diaVencimiento: item.vence }),
    monto: centavosATexto(item.montoReal ?? item.montoEstimado),
    pagado: Boolean(item.pagado),
    // Con tarjeta: si tiene conTarjeta, va al resumen siguiente; si no, al de este mes
    resumen: esTarjeta(item.medioPago) && !item.conTarjeta ? "este" : "siguiente",
    // Un gasto de cuenta pagado con tarjeta guarda con cuál, para no perderlo al editar
    ...(item.conTarjeta && !esTarjeta(item.medioPago) ? { conTarjeta: item.conTarjeta } : {}),
  }
}

// Solo los gastos sueltos se editan o se borran desde su formulario:
// los de la plantilla y las cuotas se cambian en Gastos fijos o en Cuotas
export function esGastoSuelto(item) {
  return item.origen === "manual"
}
