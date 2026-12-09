// Todos los montos se manejan en CENTAVOS ENTEROS (ej. $ 1.234,56 → 123456).
// Con decimales, JavaScript se equivoca: 0.1 + 0.2 da 0.30000000000000004.
// Con enteros las cuentas son exactas; solo se pasa a "pesos con coma" al mostrar.

// Dos formas válidas: con puntos de miles cada 3 cifras ("1.234.567") o sin puntos ("1234567"),
// y opcionalmente una coma con 1 o 2 decimales.
const FORMATO_MONTO = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/

function verificarCentavos(valor) {
  if (!Number.isInteger(valor)) {
    throw new TypeError(`Se esperaban centavos enteros y llegó: ${valor}`)
  }
}

// Convierte lo que escribe el usuario ("1.234,56") a centavos (123456).
// Devuelve null si no es un monto válido, para que el formulario muestre el error.
export function textoACentavos(texto) {
  if (typeof texto !== "string") return null
  const partes = FORMATO_MONTO.exec(texto.trim())
  if (!partes) return null

  const [, parteEntera, decimales = ""] = partes
  const pesos = Number(parteEntera.replaceAll(".", ""))
  const centavos = Number(decimales.padEnd(2, "0"))
  return pesos * 100 + centavos
}

// Separa centavos positivos en la parte entera con puntos ("1.234") y los decimales ("56")
function partesDelMonto(centavosPositivos) {
  const parteEntera = Math.floor(centavosPositivos / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".") // agrega un punto cada 3 cifras desde la derecha
  const decimales = String(centavosPositivos % 100).padStart(2, "0")
  return { parteEntera, decimales }
}

function formatearCentavos(centavos, prefijo) {
  verificarCentavos(centavos)
  const signo = centavos < 0 ? "-" : ""
  const { parteEntera, decimales } = partesDelMonto(Math.abs(centavos))
  return `${signo}${prefijo} ${parteEntera},${decimales}`
}

// Lo inverso de textoACentavos: 3880000 → "38.800" y 1326 → "13,26".
// Sirve para rellenar un formulario con un monto ya guardado.
export function centavosATexto(centavos) {
  verificarCentavos(centavos)
  const { parteEntera, decimales } = partesDelMonto(centavos)
  return decimales === "00" ? parteEntera : `${parteEntera},${decimales}`
}

export function formatearPesos(centavos) {
  return formatearCentavos(centavos, "$")
}

// Con signo, para que se vea hacia qué lado mueve: "+ $ 80.000,00" o "− $ 1.713,58"
export function formatearPesosConSigno(centavos) {
  if (centavos === 0) return formatearPesos(0)
  return `${centavos > 0 ? "+" : "−"} ${formatearPesos(Math.abs(centavos))}`
}

export function formatearDolares(centavos) {
  return formatearCentavos(centavos, "US$")
}

// La cotización también va en centavos: $ 1.525 → 152500.
// centavos de dólar × centavos de peso da "centavos × 100", por eso se divide por 100.
export function dolaresAPesos(centavosDolares, cotizacionCentavos) {
  verificarCentavos(centavosDolares)
  verificarCentavos(cotizacionCentavos)
  return Math.round((centavosDolares * cotizacionCentavos) / 100)
}

// Para totales donde algunos dólares no se pudieron pasar a pesos (el mes no tiene cotización):
// (4000000, 1326) → "$ 40.000,00 + US$ 13,26". Si no hay dólares sueltos, solo los pesos.
export function formatearPesosYDolares(centavosPesos, centavosDolares) {
  if (centavosDolares === 0) return formatearPesos(centavosPesos)
  if (centavosPesos === 0) return formatearDolares(centavosDolares)
  return `${formatearPesos(centavosPesos)} + ${formatearDolares(centavosDolares)}`
}
