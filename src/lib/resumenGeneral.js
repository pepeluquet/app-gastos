import { textoACentavos } from "@/lib/dinero"

// El resumen general del mes (el cuadro que estaba en la planilla): cuánta plata sobra (o falta)
// después de los gastos.
//
//   sueldo + ANSES + Mauri + otros cobros − otros pagos ± Ina (si está activada) − gastos = sobrante
//
// En Firestore se guarda en el documento del mes (meses/{AAAA-MM}.resumenGeneral) solo lo que se
// escribe a mano: { sueldo, anses, otros, incluirIna }. Mauri, Ina y los gastos no se guardan:
// salen de lo que la app ya calcula, así nunca quedan desactualizados.
//   sueldo, anses: centavos, o null si todavía no se cargaron.
//   otros:         [{ id, detalle, tipo: "cobro" | "pago", monto (centavos, mayor a cero) }],
//                  ej. un premio de la oficina (cobro) o un regalo para papá (pago).
//   incluirIna:    si el saldo con Ina entra en la cuenta o se deja afuera.

export const TIPOS_DE_OTRO = ["cobro", "pago"]
export const LARGO_MAXIMO_DETALLE = 60
export const MAXIMO_DE_OTROS = 20

// Un mes nuevo arranca con Ina activada, como en la planilla
export const RESUMEN_GENERAL_VACIO = { sueldo: null, anses: null, otros: [], incluirIna: true }

// Devuelven un resumen nuevo (no cambian el que reciben), listo para guardar.
// agregarOtro no pasa de MAXIMO_DE_OTROS: las reglas rechazarían la lista entera.
export function agregarOtro(resumen, otro, id) {
  if (resumen.otros.length >= MAXIMO_DE_OTROS) return resumen
  return { ...resumen, otros: [...resumen.otros, { id, ...otro }] }
}

export function quitarOtro(resumen, id) {
  return { ...resumen, otros: resumen.otros.filter((otro) => otro.id !== id) }
}

// Los cobros suman y los pagos restan
function totalDeOtros(otros) {
  return otros.reduce((total, otro) => total + (otro.tipo === "cobro" ? otro.monto : -otro.monto), 0)
}

// saldoMauri y saldoIna van con el signo de la app: positivo = me deben (suma); negativo = les debo (resta).
// gastos es el "Total del mes", en positivo.
export function calcularSobrante({ resumen, saldoMauri, saldoIna, gastos }) {
  const totalOtros = totalDeOtros(resumen.otros)
  const ina = resumen.incluirIna ? saldoIna : 0
  const sobrante = (resumen.sueldo ?? 0) + (resumen.anses ?? 0) + saldoMauri + totalOtros + ina - gastos
  return { totalOtros, ina, sobrante }
}

// Texto de la casilla de sueldo o ANSES → { monto, error }. Vacío vale: es null (todavía no se cargó).
export function prepararIngreso(texto) {
  if (String(texto ?? "").trim() === "") return { monto: null, error: null }
  const monto = textoACentavos(texto)
  if (monto === null) return { monto: null, error: "Escribí un monto válido, por ejemplo 2.000.000." }
  return { monto, error: null }
}

// Formulario de "Agregar otro" → { otro, errores }, igual que los demás formularios de la app
export function prepararOtro(formulario) {
  const detalle = String(formulario.detalle ?? "").trim()
  const monto = textoACentavos(formulario.monto)
  const errores = {}
  if (!detalle) errores.detalle = "Escribí de qué se trata, por ejemplo regalo papá."
  else if (detalle.length > LARGO_MAXIMO_DETALLE) errores.detalle = `Puede tener hasta ${LARGO_MAXIMO_DETALLE} letras.`
  if (!TIPOS_DE_OTRO.includes(formulario.tipo)) errores.tipo = "Elegí si es un cobro o un pago."
  if (monto === null) errores.monto = "Escribí el monto, por ejemplo 30.000."
  else if (monto <= 0) errores.monto = "El monto tiene que ser mayor a cero."

  if (Object.keys(errores).length > 0) return { otro: null, errores }
  return { otro: { detalle, tipo: formulario.tipo, monto }, errores: {} }
}

function esMontoGuardado(valor) {
  return Number.isInteger(valor) && valor >= 0
}

function esOtroMostrable(otro) {
  return (
    typeof otro?.id === "string" &&
    typeof otro.detalle === "string" &&
    TIPOS_DE_OTRO.includes(otro.tipo) &&
    Number.isInteger(otro.monto) &&
    otro.monto > 0
  )
}

// Lee el resumen guardado en el mes. Las reglas ya impiden guardar datos mal armados, pero si algo
// llega raro se reemplaza por el valor vacío en vez de romper la pantalla (como esGastoFijoMostrable).
export function leerResumenGeneral(guardado) {
  if (!guardado || typeof guardado !== "object") return RESUMEN_GENERAL_VACIO
  return {
    sueldo: esMontoGuardado(guardado.sueldo) ? guardado.sueldo : null,
    anses: esMontoGuardado(guardado.anses) ? guardado.anses : null,
    otros: Array.isArray(guardado.otros) ? guardado.otros.filter(esOtroMostrable) : [],
    incluirIna: typeof guardado.incluirIna === "boolean" ? guardado.incluirIna : true,
  }
}

// Arma lo que se guarda en Firestore con solo los campos que aceptan las reglas: si la pantalla
// le agregara algo propio (ej. si un renglón se está editando), las reglas rechazarían todo el guardado.
export function resumenParaGuardar(resumen) {
  return {
    sueldo: resumen.sueldo,
    anses: resumen.anses,
    incluirIna: resumen.incluirIna,
    otros: resumen.otros.map(({ id, detalle, tipo, monto }) => ({ id, detalle, tipo, monto })),
  }
}
