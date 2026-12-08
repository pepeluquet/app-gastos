import { centavosATexto, dolaresAPesos, textoACentavos } from "@/lib/dinero"
import { FORMULARIO_REPARTO_VACIO, prepararReparto, repartoAFormulario } from "@/lib/repartoFormulario"

export const CATEGORIAS = ["Servicios", "Casa", "Suscripciones", "Auto", "Tarjetas", "Personal", "Otros"]

export const MONEDAS = ["ARS", "USD"]

// En Firestore se guarda el id (no el nombre), así se puede cambiar el nombre
// que se muestra sin tener que corregir todos los gastos ya guardados.
// "corto" es para los renglones chicos de la lista del mes, donde el nombre completo no entra.
// "largo" (opcional) es el nombre en los formularios; si no está, se arma solo (ver nombreMedioPago).
// Esta es la lista de TODOS los medios; cada cuenta ve solo los de su perfil (src/lib/perfiles.js).
// "color": solo las tarjetas, con el color de cada marca, para reconocerlas de un vistazo.
// El amarillo de Mercado Pago no se lee como letra sobre blanco: los colores se usan de fondo
// (etiqueta y franja), y "texto" es la letra que se lee bien encima de ese fondo.
export const MEDIOS_DE_PAGO = [
  {
    id: "tarjeta-bbva",
    nombre: "Tarjeta BBVA",
    corto: "Tarjeta BBVA",
    tipo: "tarjeta",
    color: { fondo: "#001391", texto: "#FFFFFF", etiqueta: "BBVA" },
  },
  {
    id: "tarjeta-mp",
    nombre: "Tarjeta Mercado Pago",
    corto: "Tarjeta MP",
    tipo: "tarjeta",
    color: { fondo: "#FFE600", texto: "#1C1B18", etiqueta: "MP" },
  },
  {
    id: "tarjeta-365",
    nombre: "Tarjeta 365",
    corto: "Tarjeta 365",
    tipo: "tarjeta",
    color: { fondo: "#004B8D", texto: "#FFFFFF", etiqueta: "365" },
  },
  { id: "cuenta-mp", nombre: "Mercado Pago", corto: "Cuenta MP", tipo: "cuenta" },
  { id: "cuenta-bbva", nombre: "BBVA", corto: "Cuenta BBVA", tipo: "cuenta" },
  {
    id: "cuenta-provincia",
    nombre: "Banco Provincia",
    corto: "Débito Provincia",
    largo: "Débito Banco Provincia",
    tipo: "cuenta",
  },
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
// Casa, quién paga y reparto se validan en prepararReparto (repartoFormulario.js).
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
  const reparto = prepararReparto(formulario)
  // Nos quedamos solo con los campos que tienen error
  const erroresReales = {
    ...Object.fromEntries(Object.entries(errores).filter(([, mensaje]) => mensaje)),
    ...reparto.errores,
  }

  if (Object.keys(erroresReales).length > 0) return { gasto: null, errores: erroresReales }

  const { categoria, moneda, medioPago } = formulario
  return {
    // "activo" no va acá: se pone al crear el gasto, así editar uno desactivado no lo reactiva
    gasto: { nombre, categoria, moneda, montoEstimado, diaVencimiento, medioPago, ...reparto.datos },
    errores: {},
  }
}

// Cómo arranca el formulario de un gasto nuevo. Categoría y medio de pago van vacíos
// a propósito: así hay que elegirlos y no queda uno puesto por descuido.
export const FORMULARIO_VACIO = {
  nombre: "",
  categoria: "",
  moneda: "ARS",
  monto: "",
  diaVencimiento: "",
  medioPago: "",
  ...FORMULARIO_REPARTO_VACIO,
}

// Lo inverso de prepararGastoFijo: pasa un gasto guardado a los textos del formulario,
// para poder editarlo (3880000 → "38.800", 10 → "10").
export function gastoAFormulario(gasto) {
  return {
    nombre: gasto.nombre,
    categoria: gasto.categoria,
    moneda: gasto.moneda,
    monto: centavosATexto(gasto.montoEstimado),
    diaVencimiento: String(gasto.diaVencimiento),
    medioPago: gasto.medioPago,
    ...repartoAFormulario(gasto),
  }
}

// Busca el nombre que se muestra a partir del id guardado ("tarjeta-bbva" → "Tarjeta BBVA").
// A las cuentas se les antepone "Cuenta", para no confundir "BBVA" con "Tarjeta BBVA".
export function nombreMedioPago(id) {
  const medio = MEDIOS_DE_PAGO.find((m) => m.id === id)
  if (!medio) return id
  if (medio.largo) return medio.largo
  return medio.tipo === "cuenta" ? `Cuenta ${medio.nombre}` : medio.nombre
}

export function nombreCortoMedioPago(id) {
  return MEDIOS_DE_PAGO.find((m) => m.id === id)?.corto ?? id
}

// { fondo, texto, etiqueta } de una tarjeta; null para las cuentas (no llevan color)
export function colorDeTarjeta(id) {
  return MEDIOS_DE_PAGO.find((m) => m.id === id)?.color ?? null
}

// Revisa que un gasto leído de Firestore tenga lo mínimo para mostrarlo y sumarlo.
// Las reglas ya impiden guardar datos mal formados, pero Firestore muestra los cambios
// un instante ANTES de que el servidor los apruebe: si uno es rechazado, sin este filtro
// la pantalla se rompería en ese instante.
export function esGastoFijoMostrable(gasto) {
  return (
    typeof gasto.nombre === "string" &&
    gasto.nombre.length > 0 &&
    MONEDAS.includes(gasto.moneda) &&
    Number.isInteger(gasto.montoEstimado) &&
    Number.isInteger(gasto.diaVencimiento) &&
    gasto.diaVencimiento >= 1 &&
    gasto.diaVencimiento <= 31
  )
}

// Activos primero; dentro de cada grupo, por día de vencimiento y después por nombre.
// Devuelve una lista nueva: sort() cambiaría la original, por eso se copia con [...gastos].
export function ordenarGastosFijos(gastos) {
  return [...gastos].sort(
    (a, b) =>
      Number(b.activo) - Number(a.activo) ||
      a.diaVencimiento - b.diaVencimiento ||
      a.nombre.localeCompare(b.nombre, "es")
  )
}

// Suma los gastos activos de un mes, en centavos. Los de dólares se pasan a pesos
// con el dólar de tarjeta. Si hay dólares y todavía no hay cotización,
// totalPesos es null: mejor no mostrar un total que no es real.
export function calcularTotalFijos(gastos, dolarTarjeta) {
  const activos = gastos.filter((gasto) => gasto.activo)
  const sumar = (moneda) =>
    activos.filter((gasto) => gasto.moneda === moneda).reduce((suma, gasto) => suma + gasto.montoEstimado, 0)

  const soloPesos = sumar("ARS")
  const totalDolares = sumar("USD")
  const faltaCotizacion = totalDolares > 0 && !dolarTarjeta

  return {
    totalPesos: faltaCotizacion ? null : soloPesos + dolaresAPesos(totalDolares, dolarTarjeta ?? 0),
    soloPesos,
    totalDolares,
    faltaCotizacion,
  }
}
