import { cuotaDelMes, primeraCuotaDesde, ultimoMesDeCuotas } from "@/lib/cuotas"
import { centavosATexto, textoACentavos } from "@/lib/dinero"
import { esMesValido, mesesEntre } from "@/lib/fechas"
import { CATEGORIAS, MEDIOS_DE_PAGO, MONEDAS } from "@/lib/gastoFijo"
import { FORMULARIO_REPARTO_VACIO, prepararReparto, repartoAFormulario } from "@/lib/repartoFormulario"

// Validar el formulario de una compra en cuotas y ordenarlas para la lista.
// Los cálculos de qué cuota cae en cada mes están en cuotas.js.

// Las compras en cuotas se pagan solo con tarjeta
export const TARJETAS = MEDIOS_DE_PAGO.filter((medio) => medio.tipo === "tarjeta")

const LARGO_MAXIMO_DESCRIPCION = 60
const MAXIMO_CUOTAS = 72 // igual que en firestore.rules

function textoAEntero(texto) {
  const limpio = String(texto ?? "").trim()
  return /^\d+$/.test(limpio) ? Number(limpio) : NaN
}

// Recibe los textos del formulario y devuelve { compra, errores }, como prepararGastoFijo.
// "cuotaActual" es la respuesta a "¿qué cuota pagás en {mesHoy}?": 0 si todavía ninguna
// (la primera llega el mes que viene). Con eso se calcula primeraCuota.
export function prepararCompra(formulario, mesHoy) {
  const descripcion = String(formulario.descripcion ?? "").trim()
  const montoCuota = textoACentavos(formulario.monto)
  const cuotas = textoAEntero(formulario.cuotas)
  const cuotaActual = textoAEntero(formulario.cuotaActual)
  const cuotasValidas = Number.isInteger(cuotas) && cuotas >= 1 && cuotas <= MAXIMO_CUOTAS

  const errores = {
    descripcion: !descripcion
      ? "Escribí qué compraste."
      : descripcion.length > LARGO_MAXIMO_DESCRIPCION
        ? `La descripción puede tener hasta ${LARGO_MAXIMO_DESCRIPCION} letras.`
        : undefined,
    categoria: CATEGORIAS.includes(formulario.categoria) ? undefined : "Elegí una categoría.",
    tarjeta: TARJETAS.some((tarjeta) => tarjeta.id === formulario.tarjeta) ? undefined : "Elegí una tarjeta.",
    moneda: MONEDAS.includes(formulario.moneda) ? undefined : "Elegí pesos o dólares.",
    monto:
      montoCuota === null
        ? "Escribí el monto de cada cuota, por ejemplo 50.000 o 20,50."
        : montoCuota <= 0
          ? "El monto tiene que ser mayor a cero."
          : undefined,
    cuotas: cuotasValidas ? undefined : `La cantidad de cuotas va de 1 a ${MAXIMO_CUOTAS}.`,
    cuotaActual: !Number.isInteger(cuotaActual)
      ? "Escribí qué cuota pagás este mes (0 si todavía ninguna)."
      : cuotasValidas && cuotaActual > cuotas
        ? `Tiene que ser de 0 a ${cuotas}. Si la compra ya terminó, desactivala.`
        : undefined,
  }
  // Una compra solo lleva reparto: con tarjeta siempre pago yo, y no es de una casa
  const reparto = prepararReparto(formulario, { soloReparto: true })
  const erroresReales = {
    ...Object.fromEntries(Object.entries(errores).filter(([, mensaje]) => mensaje)),
    ...reparto.errores,
  }
  if (Object.keys(erroresReales).length > 0) return { compra: null, errores: erroresReales }

  const { categoria, tarjeta, moneda } = formulario
  return {
    // "activo" no va acá: se pone al crear, así editar una desactivada no la reactiva
    compra: {
      descripcion,
      categoria,
      tarjeta,
      moneda,
      montoCuota,
      cuotas,
      primeraCuota: primeraCuotaDesde(mesHoy, cuotaActual),
      ...reparto.datos,
    },
    errores: {},
  }
}

// Para mostrar mientras se completa el formulario: cuándo es la primera y la última cuota.
// Alcanza con la cantidad de cuotas y la cuota de este mes; si alguna está mal, null.
export function fechasDelFormulario(formulario, mesHoy) {
  const cuotas = textoAEntero(formulario.cuotas)
  const cuotaActual = textoAEntero(formulario.cuotaActual)
  if (!(cuotas >= 1 && cuotas <= MAXIMO_CUOTAS) || !(cuotaActual >= 0 && cuotaActual <= cuotas)) return null
  const primeraCuota = primeraCuotaDesde(mesHoy, cuotaActual)
  return { primeraCuota, ultimoMes: ultimoMesDeCuotas({ primeraCuota, cuotas }) }
}

// Cómo arranca el formulario de una compra nueva
export const FORMULARIO_COMPRA_VACIO = {
  descripcion: "",
  categoria: "",
  tarjeta: "",
  moneda: "ARS",
  monto: "",
  cuotas: "",
  cuotaActual: "",
  ...FORMULARIO_REPARTO_VACIO,
}

// Lo inverso de prepararCompra: una compra guardada → textos del formulario, para editarla
export function compraAFormulario(compra, mesHoy) {
  return {
    descripcion: compra.descripcion,
    categoria: compra.categoria,
    tarjeta: compra.tarjeta,
    moneda: compra.moneda,
    monto: centavosATexto(compra.montoCuota),
    cuotas: String(compra.cuotas),
    cuotaActual: String(mesesEntre(compra.primeraCuota, mesHoy) + 1),
    ...repartoAFormulario(compra),
  }
}

// En qué anda una compra este mes:
//   { tipo: "en-curso", cuota, ultimoMes } | { tipo: "por-empezar", primeraCuota } | { tipo: "terminada", ultimoMes }
export function estadoDeCompra(compra, mesHoy) {
  const cuota = cuotaDelMes(compra, mesHoy)
  if (cuota !== null) return { tipo: "en-curso", cuota, ultimoMes: ultimoMesDeCuotas(compra) }
  if (mesesEntre(mesHoy, compra.primeraCuota) > 0) return { tipo: "por-empezar", primeraCuota: compra.primeraCuota }
  return { tipo: "terminada", ultimoMes: ultimoMesDeCuotas(compra) }
}

// Primero las activas en curso (las que terminan antes, arriba), después las que todavía no
// empezaron, después las terminadas y al final las desactivadas. Devuelve una lista nueva.
export function ordenarCompras(compras, mesHoy) {
  const ORDEN = { "en-curso": 0, "por-empezar": 1, terminada: 2 }
  const grupo = (compra) => (compra.activo ? ORDEN[estadoDeCompra(compra, mesHoy).tipo] : 3)
  return [...compras].sort(
    (a, b) =>
      grupo(a) - grupo(b) ||
      ultimoMesDeCuotas(a).localeCompare(ultimoMesDeCuotas(b)) ||
      a.descripcion.localeCompare(b.descripcion, "es")
  )
}

// Revisa que una compra leída de Firestore se pueda mostrar sin romper la pantalla
// (mismo motivo que esGastoFijoMostrable)
export function esCompraMostrable(compra) {
  return (
    typeof compra.descripcion === "string" &&
    compra.descripcion.length > 0 &&
    MONEDAS.includes(compra.moneda) &&
    Number.isInteger(compra.montoCuota) &&
    compra.montoCuota > 0 &&
    Number.isInteger(compra.cuotas) &&
    compra.cuotas >= 1 &&
    esMesValido(compra.primeraCuota)
  )
}
