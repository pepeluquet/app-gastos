import { CATEGORIAS } from "@/lib/gastoFijo"
import { cuentaEnMisTotales, montoDelItem, montoEnPesos } from "@/lib/mes"

// Cálculos del resumen anual: cuánto gasté por categoría, mes a mes.
// "Gasto" es lo que salió de mi bolsillo: todo lo que pagué yo, con el monto completo
// (aunque después me devuelvan una parte). Lo que pagan Ina o Mauri no cuenta,
// igual que en los totales del mes. Se usa el monto real si está; si no, el estimado.

// Los 12 meses de un año: 2027 → ["2027-01", ..., "2027-12"]
export function mesesDelAnio(anio) {
  return Array.from({ length: 12 }, (_, indice) => `${anio}-${String(indice + 1).padStart(2, "0")}`)
}

// Suma los gastos de un mes por categoría, en pesos (centavos).
// Los dólares se pasan a pesos con el dólar DE ESE MES (así el historial no cambia).
// Si el mes no tiene dólar, los dólares no se pueden sumar: van aparte en "sinConvertir".
export function totalesDelMes(items, dolarDelMes) {
  const porCategoria = {}
  let total = 0
  let sinConvertir = 0
  for (const item of items) {
    if (!cuentaEnMisTotales(item)) continue
    const pesos = montoEnPesos(item, dolarDelMes)
    if (pesos === null) {
      sinConvertir += montoDelItem(item)
      continue
    }
    porCategoria[item.categoria] = (porCategoria[item.categoria] ?? 0) + pesos
    total += pesos
  }
  return { porCategoria, total, sinConvertir }
}

// Recibe los 12 meses del año: [{ mesId, mes, items }], con mes = null si ese mes no se armó.
// Devuelve:
//   meses:        [{ mesId, existe, porCategoria, total, sinConvertir }], uno por mes, en orden;
//   porCategoria: el total del año de cada categoría;
//   categorias:   las categorías que tuvieron algún gasto, en el orden de CATEGORIAS
//                 (así los colores y la tabla siempre van en el mismo orden);
//   total:        el total del año;
//   sinConvertir: dólares de meses sin cotización, que no entraron en los totales.
export function resumenAnual(meses) {
  const porMes = meses.map(({ mesId, mes, items }) => ({
    mesId,
    existe: Boolean(mes),
    ...(mes ? totalesDelMes(items, mes.dolarTarjeta) : { porCategoria: {}, total: 0, sinConvertir: 0 }),
  }))

  const porCategoria = {}
  for (const mes of porMes) {
    for (const [categoria, monto] of Object.entries(mes.porCategoria)) {
      porCategoria[categoria] = (porCategoria[categoria] ?? 0) + monto
    }
  }
  // Una categoría que ya no está en la lista (por si se cambia algún día) va al final
  const conocidas = CATEGORIAS.filter((categoria) => categoria in porCategoria)
  const otras = Object.keys(porCategoria).filter((categoria) => !CATEGORIAS.includes(categoria))

  return {
    meses: porMes,
    porCategoria,
    categorias: [...conocidas, ...otras.sort()],
    total: porMes.reduce((suma, mes) => suma + mes.total, 0),
    sinConvertir: porMes.reduce((suma, mes) => suma + mes.sinConvertir, 0),
  }
}

// El mes más caro (para la escala del gráfico): 0 si no hay gastos
export function mayorTotalMensual(resumen) {
  return Math.max(0, ...resumen.meses.map((mes) => mes.total))
}

// Nombres cortos para el eje del gráfico
export const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]

const NUMERO_COMPACTO = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 })

// Montos cortos para el eje: "$ 1,5 M", "$ 850 mil", "$ 0"
export function formatearCompacto(centavos) {
  const pesos = centavos / 100
  if (Math.abs(pesos) >= 1_000_000) return `$ ${NUMERO_COMPACTO.format(pesos / 1_000_000)} M`
  if (Math.abs(pesos) >= 1_000) return `$ ${NUMERO_COMPACTO.format(Math.round(pesos / 1_000))} mil`
  return `$ ${NUMERO_COMPACTO.format(pesos)}`
}

// Las marcas del eje vertical: números redondos (1, 2, 2,5 o 5 × 10^n pesos), unas 4,
// desde 0 hasta la primera que alcanza al mayor. Devuelve centavos.
export function marcasDelEje(mayor, cantidadBuscada = 4) {
  if (mayor <= 0) return [0]
  const pesos = mayor / 100
  const crudo = pesos / cantidadBuscada
  const potencia = 10 ** Math.floor(Math.log10(crudo))
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= crudo)
  const marcas = []
  // i × paso (y no sumar paso cada vez): sumar decimales muchas veces acumula errores
  for (let i = 0; ; i++) {
    const valor = i * paso
    marcas.push(Math.round(valor * 100))
    if (valor >= pesos) return marcas
  }
}
