import { centavosATexto } from "@/lib/dinero"
import { FORMULARIO_VACIO, gastoAFormulario, prepararGastoFijo } from "@/lib/gastoFijo"
import { esTarjeta } from "@/lib/mes"

// Un gasto suelto: se agrega a mano a un mes y no viene de la plantilla ni de una compra
// (ej. un regalo compartido con Mauri). Se guarda como un item más del mes, con origen "manual".
// Los campos son los mismos que los de un gasto fijo, así que se validan con prepararGastoFijo.
// La diferencia: el monto ya es el real (es un gasto que ya pasó o ya se sabe cuánto es)
// y se puede marcar como pagado al cargarlo (salvo con tarjeta: se paga con su resumen).

export const FORMULARIO_SUELTO_VACIO = { ...FORMULARIO_VACIO, pagado: true }

// Recibe los textos del formulario y devuelve { item, errores } (item null si hay errores)
export function prepararGastoSuelto(formulario) {
  const { gasto, errores } = prepararGastoFijo(formulario)
  if (!gasto) return { item: null, errores }

  const { diaVencimiento, montoEstimado, ...resto } = gasto
  return {
    item: {
      origen: "manual",
      ...resto,
      montoEstimado,
      montoReal: montoEstimado,
      vence: diaVencimiento,
      pagado: !esTarjeta(gasto.medioPago) && Boolean(formulario.pagado),
    },
    errores: {},
  }
}

// Lo inverso: un gasto suelto guardado → los textos del formulario, para editarlo.
// Si después se le cargó otro monto real desde el mes, se muestra ese.
export function itemAFormulario(item) {
  return {
    ...gastoAFormulario({ ...item, diaVencimiento: item.vence }),
    monto: centavosATexto(item.montoReal ?? item.montoEstimado),
    pagado: Boolean(item.pagado),
  }
}

// Solo los gastos sueltos se editan o se borran desde su formulario:
// los de la plantilla y las cuotas se cambian en Gastos fijos o en Cuotas
export function esGastoSuelto(item) {
  return item.origen === "manual"
}
