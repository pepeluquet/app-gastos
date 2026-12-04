import { textoACentavos } from "@/lib/dinero"

export const CATEGORIAS = ["Servicios", "Casa", "Suscripciones", "Auto", "Tarjetas", "Personal", "Otros"]

export const MONEDAS = ["ARS", "USD"]

// En Firestore se guarda el id (no el nombre), así se puede cambiar el nombre
// que se muestra sin tener que corregir todos los gastos ya guardados.
export const MEDIOS_DE_PAGO = [
  { id: "tarjeta-bbva", nombre: "Tarjeta BBVA", tipo: "tarjeta" },
  { id: "tarjeta-mp", nombre: "Tarjeta Mercado Pago", tipo: "tarjeta" },
  { id: "cuenta-mp", nombre: "Mercado Pago", tipo: "cuenta" },
  { id: "cuenta-bbva", nombre: "BBVA", tipo: "cuenta" },
]

const LARGO_MAXIMO_NOMBRE = 60

function validarNombre(nombre) {
  if (!nombre) return "Escribí un nombre para el gasto."
  if (nombre.length > LARGO_MAXIMO_NOMBRE) return `El nombre puede tener hasta ${LARGO_MAXIMO_NOMBRE} letras.`
}

function validarMonto(centavos) {
  if (centavos === null) return "Escribí un monto válido, por ejemplo 38.800 o 13,26."
  if (centavos <= 0) return "El monto tiene que ser mayor a cero."
}

function validarDia(dia) {
  if (!Number.isInteger(dia) || dia < 1 || dia > 31) return "El día de vencimiento va del 1 al 31."
}

function textoADia(texto) {
  const limpio = String(texto ?? "").trim()
  return /^\d+$/.test(limpio) ? Number(limpio) : NaN
}

// Recibe los textos del formulario y devuelve { gasto, errores }:
// si hay errores, gasto es null y errores dice qué corregir en cada campo.
export function prepararGastoFijo(formulario) {
  const nombre = String(formulario.nombre ?? "").trim()
  const montoEstimado = textoACentavos(formulario.monto)
  const diaVencimiento = textoADia(formulario.diaVencimiento)

  const errores = {
    nombre: validarNombre(nombre),
    categoria: CATEGORIAS.includes(formulario.categoria) ? undefined : "Elegí una categoría.",
    moneda: MONEDAS.includes(formulario.moneda) ? undefined : "Elegí pesos o dólares.",
    monto: validarMonto(montoEstimado),
    diaVencimiento: validarDia(diaVencimiento),
    medioPago: MEDIOS_DE_PAGO.some((medio) => medio.id === formulario.medioPago)
      ? undefined
      : "Elegí un medio de pago.",
  }
  // Nos quedamos solo con los campos que tienen error
  const erroresReales = Object.fromEntries(Object.entries(errores).filter(([, mensaje]) => mensaje))

  if (Object.keys(erroresReales).length > 0) return { gasto: null, errores: erroresReales }

  const { categoria, moneda, medioPago } = formulario
  return {
    // "activo" no va acá: se pone al crear el gasto, así editar uno desactivado no lo reactiva
    gasto: { nombre, categoria, moneda, montoEstimado, diaVencimiento, medioPago },
    errores: {},
  }
}
