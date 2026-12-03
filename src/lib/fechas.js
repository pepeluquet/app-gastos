// Los meses se guardan como texto "YYYY-MM" (ej. "2027-01"): así se ordenan bien
// alfabéticamente y sirven directo como id del documento en Firestore.
const FORMATO_MES = /^(\d{4})-(0[1-9]|1[0-2])$/

const NOMBRES_DE_MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
]

export function mesActual(fecha = new Date()) {
  const anio = fecha.getFullYear()
  // getMonth() cuenta desde 0 (enero = 0), por eso el + 1
  const mes = String(fecha.getMonth() + 1).padStart(2, "0")
  return `${anio}-${mes}`
}

export function nombreMes(mes) {
  const partes = FORMATO_MES.exec(mes)
  if (!partes) {
    throw new Error(`El mes "${mes}" no tiene el formato YYYY-MM`)
  }
  const [, anio, numeroMes] = partes
  return `${NOMBRES_DE_MESES[Number(numeroMes) - 1]} ${anio}`
}
