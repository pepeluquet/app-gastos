import { textoACentavos } from "@/lib/dinero"

// Qué cambia en un gasto del mes con cada acción. Son funciones puras: reciben el gasto
// (o lo que escribió el usuario) y devuelven los campos a guardar. Guardar lo hace useMes.js.

// Lo que escribió el usuario como monto real ("40.000" o "13,26") → { centavos, error }.
// Vacío vuelve el gasto a Estimado (centavos null).
export function prepararMontoReal(texto) {
  const limpio = String(texto ?? "").trim()
  if (!limpio) return { centavos: null, error: null }

  const centavos = textoACentavos(limpio)
  if (centavos === null) {
    return { centavos: null, error: "Ese monto no es válido. Escribilo así: 40.000 o 13,26." }
  }
  if (centavos <= 0) return { centavos: null, error: "El monto tiene que ser mayor a cero." }

  return { centavos, error: null }
}

// Marcar pagado. Si todavía no tenía monto real, se guarda el estimado como real:
// así el historial dice cuánto se pagó.
export function cambiosAlPagar(item) {
  return { pagado: true, montoReal: item.montoReal ?? item.montoEstimado }
}

// Deshacer el pago: vuelve a Pendiente (el monto real queda cargado).
export function cambiosAlDeshacerPago() {
  return { pagado: false }
}

// Pagar un resumen de tarjeta entero: los cambios de cada gasto que todavía no estaba pagado.
// Devuelve [{ id, cambios }]; los ya pagados no se tocan.
export function cambiosAlPagarResumen(items) {
  return items.filter((item) => !item.pagado).map((item) => ({ id: item.id, cambios: cambiosAlPagar(item) }))
}

// Deshacer el pago de un resumen entero: todos sus gastos vuelven a sin pagar.
export function cambiosAlDeshacerPagoResumen(items) {
  return items.filter((item) => item.pagado).map((item) => ({ id: item.id, cambios: cambiosAlDeshacerPago() }))
}

// El día en que vence un resumen ("8") → { dia, error }
export function prepararDiaResumen(texto) {
  const limpio = String(texto ?? "").trim()
  if (!/^\d{1,2}$/.test(limpio)) return { dia: null, error: "Escribí un día del 1 al 31." }
  const dia = Number(limpio)
  if (dia < 1 || dia > 31) return { dia: null, error: "Escribí un día del 1 al 31." }
  return { dia, error: null }
}
