import { moverMes } from "@/lib/fechas"

// Aguinaldo de Aldana: en junio y en diciembre se le paga la mitad del mejor mes del semestre
// (enero a junio, o julio a diciembre). La app lo sugiere mirando lo que se le pagó cada mes.

// Junio y diciembre son los meses del aguinaldo
export function esMesDeAguinaldo(mesId) {
  return mesId.endsWith("-06") || mesId.endsWith("-12")
}

// Los 6 meses del semestre que termina en ese mes: "2026-12" → ["2026-07", ..., "2026-12"]
export function mesesDelSemestre(mesId) {
  return Array.from({ length: 6 }, (_, indice) => moverMes(mesId, indice - 5))
}

// "Aldana", "aldana " o "ALDANA" → "aldana" (sin mayúsculas, espacios de más ni tildes)
function normalizar(texto) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
}

// Se reconoce por el nombre: así también cuentan los meses importados de la planilla
export function esAguinaldoDeAldana(item) {
  const nombre = normalizar(item.nombre)
  return nombre.includes("aldana") && nombre.includes("aguinaldo")
}

export function esPagoDeAldana(item) {
  return normalizar(item.nombre).includes("aldana") && !esAguinaldoDeAldana(item)
}

// Lo que se le pagó a Aldana en un mes, en centavos. Solo los montos reales (lo que de verdad
// se le pagó, no lo estimado) y en pesos. Si hubo más de un pago ese mes, se suman.
export function pagadoAAldana(items) {
  return items
    .filter((item) => esPagoDeAldana(item) && item.moneda !== "USD" && Number.isInteger(item.montoReal))
    .reduce((suma, item) => suma + item.montoReal, 0)
}

// Recibe el mes del aguinaldo y los meses leídos: [{ mesId, items }] (pueden venir de más o de menos).
// Devuelve null si no es junio o diciembre, o si no hay ningún pago a Aldana en el semestre.
// Si no: { monto, mejorMes, mejorMonto }: monto es la mitad del mejor mes, redondeada al centavo.
export function sugerirAguinaldo(mesId, meses) {
  if (!esMesDeAguinaldo(mesId)) return null
  const semestre = new Set(mesesDelSemestre(mesId))
  let mejor = null
  for (const { mesId: id, items } of meses) {
    if (!semestre.has(id)) continue
    const monto = pagadoAAldana(items)
    // Ante un empate queda el primero (el más viejo)
    if (monto > 0 && (!mejor || monto > mejor.mejorMonto)) mejor = { mejorMes: id, mejorMonto: monto }
  }
  if (!mejor) return null
  return { monto: Math.round(mejor.mejorMonto / 2), ...mejor }
}

// Ya hay un aguinaldo cargado en el mes: entonces no se vuelve a sugerir
export function yaTieneAguinaldo(items) {
  return items.some(esAguinaldoDeAldana)
}

// El gasto suelto del aguinaldo, listo para agregar al mes. Copia del pago a Aldana del mes
// (modelo) la categoría, el medio de pago, el día y el reparto; si no hay modelo, usa lo de
// siempre: Casa, Cuenta Mercado Pago, el 10 y 50 % con Ina. Queda Pendiente (falta pagarlo).
export function itemDelAguinaldo(monto, modelo = null) {
  return {
    origen: "manual",
    nombre: "Aguinaldo Aldana",
    categoria: modelo?.categoria ?? "Casa",
    moneda: "ARS",
    montoEstimado: monto,
    montoReal: monto,
    vence: Number.isInteger(modelo?.vence) ? modelo.vence : 10,
    medioPago: modelo?.medioPago ?? "cuenta-mp",
    pagado: false,
    pagaQuien: "yo",
    reparto: modelo?.reparto ?? { persona: "ina", porcentaje: 50 },
  }
}
