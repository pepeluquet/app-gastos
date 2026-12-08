import { MEDIOS_DE_PAGO } from "@/lib/gastoFijo"
import { mesAnterior, mesSiguiente, nombreMes } from "@/lib/fechas"
import { PERFILES, tarjetasDelPerfil } from "@/lib/perfiles"

// Pagar con tarjeta un gasto del mes que se suele pagar desde una cuenta (ej. camuzzi).
//
// Así lo lleva Pepe: lo que entra en el resumen de una tarjeta son compras del mes ANTERIOR, ya hechas.
// Si el camuzzi de diciembre se paga con la Tarjeta MP:
//   - en diciembre queda "Pagado con Tarjeta MP" (conTarjeta: "tarjeta-mp"). No suma en mis totales de
//     diciembre (la plata sale recién al pagar el resumen), pero sí cuenta para Mauri e Ina en diciembre;
//   - en enero aparece dentro del Resumen MP como "camuzzi sauco (de diciembre)", sin reparto
//     (el reparto ya se contó en diciembre). Es lo que antes se cargaba a mano: "pague camuzzi con tarjeta".
// Si enero ya existe, el gasto se agrega en el momento; si no, lo agrega "Preparar mes siguiente".
// El gasto de enero tiene un id fijo (idEnElResumen): así nunca se duplica y "Deshacer" lo encuentra.

const TARJETAS = MEDIOS_DE_PAGO.filter((medio) => medio.tipo === "tarjeta")
const LARGO_MAXIMO_NOMBRE = 60

// Las tarjetas con las que se puede pagar: las del perfil de la cuenta
export function tarjetasParaPagar(perfil = PERFILES.completo) {
  return tarjetasDelPerfil(perfil)
}

function esTarjeta(medioPago) {
  return TARJETAS.some((tarjeta) => tarjeta.id === medioPago)
}

// Se puede pagar con tarjeta un gasto que se paga desde una cuenta, que pago yo y que todavía no está pagado
export function puedePagarseConTarjeta(item) {
  return item.origen !== "compra" && !esTarjeta(item.medioPago) && (item.pagaQuien ?? "yo") === "yo" && !item.pagado
}

export function idEnElResumen(item) {
  return `con-tarjeta-${item.id}`
}

// Los cambios del gasto de este mes. null si la tarjeta no existe o no se puede.
export function cambiosAlPagarConTarjeta(item, tarjeta, centavos) {
  if (!esTarjeta(tarjeta) || !puedePagarseConTarjeta(item)) return null
  return { pagado: true, montoReal: centavos ?? item.montoReal ?? item.montoEstimado, conTarjeta: tarjeta }
}

// "Diciembre 2026" → "diciembre"
function nombreCortoDelMes(mesId) {
  return nombreMes(mesId).split(" ")[0].toLowerCase()
}

// El mes en que entra al resumen: el siguiente
export function mesDelResumen(mesId) {
  return mesSiguiente(mesId)
}

// El gasto que va al resumen del mes siguiente (sin id). mesId es el mes en que se pagó con tarjeta.
export function gastoEnElResumenSiguiente(item, mesId) {
  const sufijo = ` (de ${nombreCortoDelMes(mesId)})`
  const monto = item.montoReal ?? item.montoEstimado
  return {
    origen: "manual",
    nombre: item.nombre.slice(0, LARGO_MAXIMO_NOMBRE - sufijo.length) + sufijo,
    categoria: item.categoria,
    moneda: item.moneda,
    montoEstimado: monto,
    montoReal: monto,
    vence: item.vence,
    medioPago: item.conTarjeta,
    pagado: false,
    pagaQuien: "yo",
  }
}

// Para "Preparar mes siguiente" (mesId es el mes nuevo): los gastos que el mes anterior se pagaron
// con tarjeta, con su id fijo
export function gastosConTarjetaDelMesAnterior(itemsMesAnterior, mesId) {
  const pagados = itemsMesAnterior.filter((item) => item.conTarjeta && esTarjeta(item.conTarjeta))
  if (pagados.length === 0) return []
  return pagados.map((item) => ({ id: idEnElResumen(item), ...gastoEnElResumenSiguiente(item, mesAnterior(mesId)) }))
}

// Lo que este mes se cargó a una tarjeta y entra en el resumen del mes que viene (todo lo que tiene
// conTarjeta: compras con tarjeta y gastos de cuenta pagados con tarjeta), separado por tarjeta.
// Devuelve [{ tarjeta, nombre, items, total, dolares }] en el orden de las tarjetas, sin las vacías.
// total: los pesos (los dólares se pasan con el dólar del mes; si no hay, van aparte en dolares).
export function comprasConTarjetaDelMes(items, dolarDelMes, montoEnPesos) {
  return TARJETAS.map((tarjeta) => {
    const deLaTarjeta = items.filter((item) => item.conTarjeta === tarjeta.id)
    let total = 0
    let dolares = 0
    for (const item of deLaTarjeta) {
      const pesos = montoEnPesos(item, dolarDelMes)
      if (pesos === null) dolares += item.montoReal ?? item.montoEstimado
      else total += pesos
    }
    return { tarjeta: tarjeta.id, nombre: tarjeta.nombre, items: deLaTarjeta, total, dolares }
  }).filter((grupo) => grupo.items.length > 0)
}
