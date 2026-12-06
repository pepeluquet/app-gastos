import { centavosATexto, textoACentavos } from "@/lib/dinero"

// Inversiones: seguimiento a mano de dos fondos, FIMA y Cocos.
// Cada carga es una foto del fondo en un día:
//   { fondo: "FIMA" | "Cocos", fecha: "AAAA-MM-DD", aporte: centavos (lo que puse ese día, puede ser 0),
//     saldo: centavos (lo que vale todo el fondo ese día, ya con el aporte) }
// Con eso se calcula cuánto puse en total y cuánto ganó: ganancia = saldo − todo lo aportado.

// Esta lista se repite en firestore.rules (reglasFirestore.test.js avisa si quedan distintas)
export const FONDOS = ["FIMA", "Cocos"]

// "2026-12-06": año, mes (01 a 12) y día (01 a 31)
const FORMATO_FECHA = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

// Revisa que la fecha exista de verdad (ej. "2026-02-30" no existe)
export function esFechaValida(fecha) {
  const partes = FORMATO_FECHA.exec(fecha ?? "")
  if (!partes) return false
  const [, anio, mes, dia] = partes.map(Number)
  const real = new Date(anio, mes - 1, dia)
  return real.getFullYear() === anio && real.getMonth() === mes - 1 && real.getDate() === dia
}

// La fecha de hoy como "AAAA-MM-DD" (en la hora de la compu o el celular, no en UTC)
export function hoy(fecha = new Date()) {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0")
  const dia = String(fecha.getDate()).padStart(2, "0")
  return `${fecha.getFullYear()}-${mes}-${dia}`
}

// "2026-12-06" → "06/12/2026"
export function formatearFecha(fecha) {
  const [anio, mes, dia] = fecha.split("-")
  return `${dia}/${mes}/${anio}`
}

export const FORMULARIO_INVERSION_VACIO = { fondo: "FIMA", fecha: "", aporte: "", saldo: "" }

// Textos del formulario → { inversion, errores }, como prepararGastoFijo.
// El aporte vacío cuenta como 0 (un día en que solo se mira cuánto vale el fondo).
export function prepararInversion(formulario) {
  const errores = {}
  const aporteTexto = String(formulario.aporte ?? "").trim()
  const aporte = aporteTexto === "" ? 0 : textoACentavos(aporteTexto)
  const saldo = textoACentavos(String(formulario.saldo ?? ""))

  if (!FONDOS.includes(formulario.fondo)) errores.fondo = "Elegí el fondo."
  if (!esFechaValida(formulario.fecha)) errores.fecha = "Elegí la fecha."
  if (aporte === null) errores.aporte = "Escribí el aporte, por ejemplo 100.000 (o dejalo vacío si no pusiste nada)."
  if (saldo === null) errores.saldo = "Escribí el saldo total del fondo ese día, por ejemplo 1.250.000."

  if (Object.keys(errores).length > 0) return { inversion: null, errores }
  return { inversion: { fondo: formulario.fondo, fecha: formulario.fecha, aporte, saldo }, errores: {} }
}

export function inversionAFormulario(inversion) {
  return {
    fondo: inversion.fondo,
    fecha: inversion.fecha,
    aporte: inversion.aporte === 0 ? "" : centavosATexto(inversion.aporte),
    saldo: centavosATexto(inversion.saldo),
  }
}

// Revisa una carga leída de Firestore antes de mostrarla o sumarla
export function esInversionMostrable(inversion) {
  return (
    FONDOS.includes(inversion?.fondo) &&
    esFechaValida(inversion.fecha) &&
    Number.isInteger(inversion.aporte) &&
    inversion.aporte >= 0 &&
    Number.isInteger(inversion.saldo) &&
    inversion.saldo >= 0
  )
}

// Ganancia como porcentaje de lo aportado, con un decimal: (25000, 100000) → 25. null si no hay aportes.
export function porcentajeDeGanancia(ganancia, aportado) {
  if (aportado <= 0) return null
  return Math.round((ganancia / aportado) * 1000) / 10
}

// Las cargas de UN fondo, en orden de fecha, con las cuentas de cada una:
//   aportado:   todo lo que puse hasta ese día (incluido el aporte de ese día);
//   ganancia:   saldo − aportado (lo que ganó el fondo desde el principio);
//   rendimiento: lo que ganó desde la carga anterior, sin contar el aporte nuevo
//                (saldo − saldo anterior − aporte). null en la primera carga.
// Devuelve { cargas (de la más nueva a la más vieja, para mostrar), saldo, aportado, ganancia, porcentaje }.
// Si el fondo no tiene cargas: saldo, aportado y ganancia en 0.
export function resumenDelFondo(cargasDelFondo) {
  const ordenadas = [...cargasDelFondo].sort((a, b) => a.fecha.localeCompare(b.fecha))
  let aportado = 0
  let saldoAnterior = null
  const conCuentas = ordenadas.map((carga) => {
    aportado += carga.aporte
    const rendimiento = saldoAnterior === null ? null : carga.saldo - saldoAnterior - carga.aporte
    saldoAnterior = carga.saldo
    return { ...carga, aportado, ganancia: carga.saldo - aportado, rendimiento }
  })
  const ultima = conCuentas.at(-1)
  const saldo = ultima?.saldo ?? 0
  const ganancia = saldo - aportado
  return { cargas: conCuentas.reverse(), saldo, aportado, ganancia, porcentaje: porcentajeDeGanancia(ganancia, aportado) }
}

// Todas las cargas → un resumen por fondo (en el orden de FONDOS) y el total de los dos
export function resumenInversiones(inversiones) {
  const fondos = FONDOS.map((fondo) => ({
    fondo,
    ...resumenDelFondo(inversiones.filter((inversion) => inversion.fondo === fondo)),
  }))
  const saldo = fondos.reduce((suma, fondo) => suma + fondo.saldo, 0)
  const aportado = fondos.reduce((suma, fondo) => suma + fondo.aportado, 0)
  const ganancia = saldo - aportado
  return { fondos, total: { saldo, aportado, ganancia, porcentaje: porcentajeDeGanancia(ganancia, aportado) } }
}

// ---- Gráfico de evolución ----

// Días desde 1970 (en UTC, así no molestan los cambios de horario): sirve para ubicar cada
// carga en el eje del tiempo, con la distancia real entre fechas
export function diaDeLaFecha(fecha) {
  const [anio, mes, dia] = fecha.split("-").map(Number)
  return Date.UTC(anio, mes - 1, dia) / 86_400_000
}

// Los puntos del gráfico de un fondo, de la carga más vieja a la más nueva:
// [{ id, fecha, dia, saldo, aportado, ganancia }]. Recibe las cargas de resumenDelFondo.
export function puntosDelGrafico(cargasConCuentas) {
  return [...cargasConCuentas]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map(({ id, fecha, saldo, aportado, ganancia }) => ({ id, fecha, dia: diaDeLaFecha(fecha), saldo, aportado, ganancia }))
}

// Las marcas del eje vertical para montos entre "menor" y "mayor" (centavos): números redondos
// (1, 2, 2,5 o 5 × 10^n pesos), unas 4. No arranca en 0: en una línea importa ver cómo cambia,
// y desde 0 la diferencia entre saldo y aportado (la ganancia) casi no se vería.
export function marcasDelRango(menor, mayor, cantidadBuscada = 4) {
  const desde = menor / 100
  const hasta = mayor / 100
  // Si todo vale lo mismo, se abre un poco el rango para que la línea quede al medio
  const ancho = hasta > desde ? hasta - desde : Math.max(Math.abs(hasta), 1)
  const crudo = ancho / cantidadBuscada
  const potencia = 10 ** Math.floor(Math.log10(crudo))
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= crudo)
  const primero = Math.floor((hasta > desde ? desde : desde - ancho / 2) / paso)
  const marcas = []
  for (let i = primero; ; i++) {
    marcas.push(Math.round(i * paso * 100))
    if (i * paso >= (hasta > desde ? hasta : hasta + ancho / 2)) return marcas
  }
}

// "2026-10-01" → "01/10/26": corto, para el eje del tiempo
export function formatearFechaCorta(fecha) {
  const [anio, mes, dia] = fecha.split("-")
  return `${dia}/${mes}/${anio.slice(2)}`
}
