import { centavosATexto, textoACentavos } from "@/lib/dinero"
import { MEDIOS_DE_PAGO } from "@/lib/gastoFijo"
import { cuentasDelPerfil, mediosDelPerfil, PERFILES } from "@/lib/perfiles"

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

// Con qué arranca escrito el campo "Monto real": el real si ya está, si no el estimado.
// Antes arrancaba vacío con el estimado en gris (placeholder): parecía escrito, y al tocar
// "Guardar monto" se guardaba vacío y el gasto quedaba en Estimado (pasó el 2026-12-07).
export function textoInicialDelMonto(item) {
  return centavosATexto(item.montoReal ?? item.montoEstimado)
}

// Los medios de pago a los que se puede pasar un gasto de este mes:
// - las cuotas de una compra, ninguno: van siempre con la tarjeta de la compra;
// - un gasto de cuenta, solo otra cuenta: si se paga con tarjeta, pasa al resumen del mes siguiente
//   (eso lo hacen los botones de pagoConTarjeta.js, no este cambio);
// - un gasto que ya está en un resumen, cualquiera (ej. corregir la tarjeta, o que se pagó desde una cuenta);
// - un gasto ya pagado con tarjeta, ninguno (primero hay que deshacer el pago).
// Siempre entre los medios del perfil de la cuenta (src/lib/perfiles.js).
export function mediosPosibles(item, perfil = PERFILES.completo) {
  if (item.origen === "compra" || item.conTarjeta) return []
  const esDeTarjeta = MEDIOS_DE_PAGO.some((medio) => medio.id === item.medioPago && medio.tipo === "tarjeta")
  return esDeTarjeta ? mediosDelPerfil(perfil) : cuentasDelPerfil(perfil)
}

// Cambiar con qué se paga un gasto solo en este mes (ej. camuzzi con la Tarjeta MP en vez de la cuenta).
// El gasto fijo no cambia: el mes siguiente vuelve al de siempre.
// Devuelve null si no hay nada que cambiar o el medio no es válido para ese gasto.
export function cambiosAlCambiarMedio(item, medioPago, perfil = PERFILES.completo) {
  if (medioPago === item.medioPago) return null
  if (!mediosPosibles(item, perfil).some((medio) => medio.id === medioPago)) return null
  return { medioPago }
}
