import { dolaresAPesos } from "@/lib/dinero"
import { MEDIOS_DE_PAGO } from "@/lib/gastoFijo"

// Cálculos de un mes. Cada gasto del mes ("item") guarda dos datos de su avance:
//   montoReal: null mientras no se sabe el monto real, o los centavos cuando ya llegó la factura;
//   pagado:    true cuando ya se pagó.
// El estado NO se guarda: se calcula con esos dos datos, así nunca puede quedar
// un gasto "Pendiente" sin monto real o "Estimado" estando pagado.

const ES_TARJETA = new Set(MEDIOS_DE_PAGO.filter((medio) => medio.tipo === "tarjeta").map((medio) => medio.id))

export function esTarjeta(medioPago) {
  return ES_TARJETA.has(medioPago)
}

// "estimado" (gris), "pendiente" (ámbar) o "pagado" (verde)
export function estadoDelItem(item) {
  if (item.pagado) return "pagado"
  if (item.montoReal !== null && item.montoReal !== undefined) return "pendiente"
  return "estimado"
}

// El monto que cuenta, en su moneda original: el real si ya se cargó, si no el estimado
export function montoDelItem(item) {
  return item.montoReal ?? item.montoEstimado
}

// El monto que cuenta, en pesos. Los dólares se pasan con el dólar guardado EN ESE MES,
// así el historial no cambia si después se actualiza la cotización.
// Devuelve null si está en dólares y el mes no tiene cotización.
export function montoEnPesos(item, dolarDelMes) {
  const monto = montoDelItem(item)
  if (item.moneda !== "USD") return monto
  if (!dolarDelMes) return null
  return dolaresAPesos(monto, dolarDelMes)
}

// Los totales de arriba de la pantalla, en centavos de peso.
// Los gastos en dólares sin cotización no se suman (y faltaCotizacion avisa).
export function calcularTotalesMes(items, dolarDelMes) {
  const totales = { total: 0, pagado: 0, faltaPagar: 0, porTarjeta: {}, faltaCotizacion: false }

  for (const item of items) {
    const pesos = montoEnPesos(item, dolarDelMes)
    if (pesos === null) {
      totales.faltaCotizacion = true
      continue
    }
    totales.total += pesos
    if (item.pagado) totales.pagado += pesos
    else totales.faltaPagar += pesos
    if (esTarjeta(item.medioPago)) {
      totales.porTarjeta[item.medioPago] = (totales.porTarjeta[item.medioPago] ?? 0) + pesos
    }
  }

  return totales
}
