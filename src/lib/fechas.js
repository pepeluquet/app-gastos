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

// Suma (o resta, con números negativos) meses a un "YYYY-MM": ("2026-12", 1) → "2027-01"
export function moverMes(mes, cantidad) {
  const partes = FORMATO_MES.exec(mes)
  if (!partes) {
    throw new Error(`El mes "${mes}" no tiene el formato YYYY-MM`)
  }
  const [, anio, numeroMes] = partes
  // Date acomoda solo los desbordes: el mes 12 de 2026 (contando desde 0) es enero de 2027
  return mesActual(new Date(Number(anio), Number(numeroMes) - 1 + cantidad, 1))
}

export function mesAnterior(mes) {
  return moverMes(mes, -1)
}

export function mesSiguiente(mes) {
  return moverMes(mes, 1)
}

// Para revisar un mes que viene de afuera, por ejemplo de la dirección /mes/2027-01
export function esMesValido(mes) {
  return typeof mes === "string" && FORMATO_MES.test(mes)
}

// Cuántos meses hay de "desde" a "hasta": ("2026-04", "2026-12") → 8. Negativo si "hasta" es antes.
export function mesesEntre(desde, hasta) {
  const [anioDesde, mesDesde] = desde.split("-").map(Number)
  const [anioHasta, mesHasta] = hasta.split("-").map(Number)
  return (anioHasta - anioDesde) * 12 + (mesHasta - mesDesde)
}
