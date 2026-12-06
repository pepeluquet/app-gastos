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
