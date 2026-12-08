import { dolaresAPesos } from "@/lib/dinero"
import { montoDelItem, montoEnPesos } from "@/lib/mes"
import { CASAS } from "@/lib/repartoFormulario"

// Las listas y la sugerencia viven en repartoFormulario.js (así gastoFijo.js puede usarlas sin
// importar mes.js, que importa gastoFijo.js: sería un círculo). Se reexportan para usarlas desde acá.
export { CASAS, PERSONAS, repartoSugerido } from "@/lib/repartoFormulario"

// Cálculos de casas y repartos. Cada gasto puede guardar:
//   casa:      "sauco" | "duraznillo" (opcional);
//   pagaQuien: "yo" | "ina" | "mauri" (quién lo pagó en la realidad; si falta, "yo");
//   reparto:   con quién se reparte y cuánto le toca A ESA PERSONA (opcional):
//              { persona: "ina", porcentaje: 50 }  o  { persona: "ina", monto: 1500000 }
//              (el monto fijo va en centavos, en la moneda del gasto).
// Con eso sale todo:
//   - si pagué yo, la persona me debe su parte;
//   - si pagó la persona, yo le debo lo que me toca a mí (el total menos su parte).

// Cuánto le toca a la persona del reparto, en centavos y en la moneda del gasto.
// El monto fijo nunca puede pasarse del total (si el gasto bajó, le toca todo).
export function parteDeLaPersona(monto, reparto) {
  if (!reparto) return 0
  if (reparto.monto !== undefined) return Math.min(reparto.monto, monto)
  return Math.round((monto * reparto.porcentaje) / 100)
}

// Lo que un gasto deja debiendo entre yo y la persona del reparto, en pesos:
//   { persona, meDebe }  si pagué yo y ella me debe su parte;
//   { persona, leDebo }  si pagó ella y yo le debo la mía.
// null si no hay nada que repartir (sin reparto, o la parte que se debe es 0).
// Si es en dólares y no hay cotización, devuelve { persona, faltaDolar: true }.
export function deudaDelItem(item, dolarDelMes) {
  const { reparto } = item
  if (!reparto) return null
  const pagaQuien = item.pagaQuien ?? "yo"
  // Solo cuentan los gastos entre yo y la persona del reparto
  if (pagaQuien !== "yo" && pagaQuien !== reparto.persona) return null

  const totalPesos = montoEnPesos(item, dolarDelMes)
  if (totalPesos === null) return { persona: reparto.persona, faltaDolar: true }
  const parte = parteDeLaPersona(montoDelItem(item), reparto)
  const partePesos = item.moneda === "USD" ? dolaresAPesos(parte, dolarDelMes) : parte

  if (pagaQuien === "yo") return partePesos > 0 ? { persona: reparto.persona, meDebe: partePesos } : null
  const miParte = totalPesos - partePesos
  return miParte > 0 ? { persona: reparto.persona, leDebo: miParte } : null
}

// Las cuentas del mes con una persona (Ina o Mauri), en pesos:
//   cobros:   los cobros fijos de esa persona (ej. el alquiler de Mauri) [{ nombre, monto }];
//   meDebe:   lo que pagué yo y le toca a ella     [{ item, monto }];
//   leDebo:   lo que pagó ella y me toca a mí      [{ item, monto }];
//   saldo:    cobros + meDebe − leDebo. Positivo: me debe; negativo: le debo;
//   sinDolar: gastos en dólares que no se pudieron sumar porque falta la cotización.
export function resumenConPersona({ items, persona, dolarDelMes, cobros = [] }) {
  const meDebe = []
  const leDebo = []
  const sinDolar = []
  for (const item of items) {
    const deuda = deudaDelItem(item, dolarDelMes)
    if (!deuda || deuda.persona !== persona) continue
    if (deuda.faltaDolar) sinDolar.push(item)
    else if (deuda.meDebe !== undefined) meDebe.push({ item, monto: deuda.meDebe })
    else leDebo.push({ item, monto: deuda.leDebo })
  }
  const cobrosDeLaPersona = cobros
    .filter((cobro) => cobro.persona === persona)
    .map(({ nombre, monto }) => ({ nombre, monto }))

  const sumar = (lista) => lista.reduce((total, { monto }) => total + monto, 0)
  const totalCobros = sumar(cobrosDeLaPersona)
  const totalMeDebe = sumar(meDebe)
  const totalLeDebo = sumar(leDebo)
  return {
    cobros: cobrosDeLaPersona,
    meDebe,
    leDebo,
    totalCobros,
    totalMeDebe,
    totalLeDebo,
    saldo: totalCobros + totalMeDebe - totalLeDebo,
    sinDolar,
  }
}

// Siempre el mismo orden: primero Servicoop, después Camuzzi y al final los demás por nombre.
// Así las tarjetas de las dos casas (y la de Mauri) se leen igual.
const ORDEN_DE_SERVICIOS = ["servicoop", "camuzzi"]

function lugarDelServicio(nombre) {
  const minusculas = nombre.toLowerCase()
  const lugar = ORDEN_DE_SERVICIOS.findIndex((servicio) => minusculas.includes(servicio))
  return lugar === -1 ? ORDEN_DE_SERVICIOS.length : lugar
}

function compararServicios(a, b) {
  return lugarDelServicio(a.nombre) - lugarDelServicio(b.nombre) || a.nombre.localeCompare(b.nombre, "es")
}

function ordenarServicios(items) {
  return [...items].sort(compararServicios)
}

// Lo mismo para filas { item, monto } (ej. lo que le toca a Mauri)
export function ordenarFilasPorServicio(filas) {
  return [...filas].sort((a, b) => compararServicios(a.item, b.item))
}

// Los gastos de cada casa con su total en pesos, en el orden de CASAS (Sauco, Duraznillo).
// Los que están en dólares sin cotización van en sinDolar y no se suman.
export function gastosPorCasa(items, dolarDelMes) {
  return CASAS.map((casa) => {
    const deLaCasa = ordenarServicios(items.filter((item) => item.casa === casa.id))
    const conMonto = []
    const sinDolar = []
    for (const item of deLaCasa) {
      const monto = montoEnPesos(item, dolarDelMes)
      if (monto === null) sinDolar.push(item)
      else conMonto.push({ item, monto })
    }
    return {
      casa: casa.id,
      nombre: casa.nombre,
      items: conMonto,
      total: conMonto.reduce((total, { monto }) => total + monto, 0),
      sinDolar,
    }
  })
}
