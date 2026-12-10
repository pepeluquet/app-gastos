import { cuotasDelMes } from "@/lib/cuotas"
import { dolaresAPesos } from "@/lib/dinero"
import { MEDIOS_DE_PAGO, MONEDAS } from "@/lib/gastoFijo"
import { gastosConTarjetaDelMesAnterior } from "@/lib/pagoConTarjeta"

// Cálculos de un mes. Cada gasto del mes ("item") guarda dos datos de su avance:
//   montoReal: null mientras no se sabe el monto real, o los centavos cuando ya llegó la factura;
//   pagado:    true cuando ya se pagó.
// El estado NO se guarda: se calcula con esos dos datos, así nunca puede quedar
// un gasto "Pendiente" sin monto real o "Estimado" estando pagado.

const ES_TARJETA = new Set(MEDIOS_DE_PAGO.filter((medio) => medio.tipo === "tarjeta").map((medio) => medio.id))

export function esTarjeta(medioPago) {
  return ES_TARJETA.has(medioPago)
}

// "estimado" (gris), "pendiente" (ámbar) o "pagado" (verde)
export function estadoDelItem(item) {
  if (item.pagado) return "pagado"
  if (item.montoReal !== null && item.montoReal !== undefined) return "pendiente"
  return "estimado"
}

// El monto que cuenta, en su moneda original: el real si ya se cargó, si no el estimado
export function montoDelItem(item) {
  return item.montoReal ?? item.montoEstimado
}

// El monto que cuenta, en pesos. Los dólares se pasan con el dólar guardado EN ESE MES,
// así el historial no cambia si después se actualiza la cotización.
// Devuelve null si está en dólares y el mes no tiene cotización.
export function montoEnPesos(item, dolarDelMes) {
  const monto = montoDelItem(item)
  if (item.moneda !== "USD") return monto
  if (!dolarDelMes) return null
  return dolaresAPesos(monto, dolarDelMes)
}

// Los totales de arriba de la pantalla, en centavos de peso.
// Si el mes no tiene cotización, los gastos en dólares no se pueden sumar a los pesos:
// van aparte en "sinConvertir" (en centavos de dólar) y faltaCotizacion avisa.
// Así la pantalla puede mostrar "$ 40.000 + US$ 13,26" en vez de esconder los dólares.
// Los gastos que paga otra persona (pagaQuien Ina o Mauri) no salen de mi bolsillo:
// no se suman acá. Cuentan en el resumen con esa persona (ver repartos.js).
// Los pagados con tarjeta (conTarjeta) tampoco: se suman el mes siguiente, en el resumen.
export function calcularTotalesMes(items, dolarDelMes) {
  const totales = {
    total: 0,
    pagado: 0,
    faltaPagar: 0,
    porTarjeta: {},
    faltaCotizacion: false,
    sinConvertir: { total: 0, pagado: 0, faltaPagar: 0 },
  }

  for (const item of items) {
    if (!cuentaEnMisTotales(item)) continue
    const pesos = montoEnPesos(item, dolarDelMes)
    if (pesos === null) {
      const dolares = montoDelItem(item)
      totales.faltaCotizacion = true
      totales.sinConvertir.total += dolares
      if (item.pagado) totales.sinConvertir.pagado += dolares
      else totales.sinConvertir.faltaPagar += dolares
      continue
    }
    totales.total += pesos
    if (item.pagado) totales.pagado += pesos
    else totales.faltaPagar += pesos
    if (esTarjeta(item.medioPago)) {
      totales.porTarjeta[item.medioPago] = (totales.porTarjeta[item.medioPago] ?? 0) + pesos
    }
  }

  return totales
}

// Si pagaQuien falta, es un gasto de antes de la Etapa 6: lo pagaba yo
export function loPagoYo(item) {
  return (item.pagaQuien ?? "yo") === "yo"
}

// Lo que suma en mis totales del mes (y en el anual): lo que pago yo, salvo lo que pagué con
// tarjeta un gasto de cuenta (conTarjeta): esa plata sale el mes siguiente, con el resumen.
export function cuentaEnMisTotales(item) {
  return loPagoYo(item) && !item.conTarjeta
}

// Los gastos que paga Ina van aparte en la pantalla del mes: no salen de mi bolsillo,
// solo cuentan para el saldo con ella.
export function loPagaIna(item) {
  return item.pagaQuien === "ina"
}

// Los gastos que paga Ina como vencimientos sueltos, ordenados por día (sin día al final)
export function vencimientosDeIna(items) {
  return items
    .filter(loPagaIna)
    .map((item) => ({ tipo: "gasto", id: item.id, nombre: item.nombre, dia: item.vence ?? null, item }))
    .sort((a, b) => (a.dia ?? 99) - (b.dia ?? 99) || a.nombre.localeCompare(b.nombre, "es"))
}

// "Tarjeta BBVA" → "Resumen BBVA"
export function nombreDelResumen(medioPago) {
  const medio = MEDIOS_DE_PAGO.find((m) => m.id === medioPago)
  return medio.nombre.replace(/^Tarjeta /, "Resumen ")
}

// El estado de un resumen sale de sus gastos:
// Pagado si están todos pagados; Pendiente si ya se conoce el monto real de todos; si no, Estimado.
function estadoDelResumen(items) {
  const estados = items.map(estadoDelItem)
  if (estados.every((estado) => estado === "pagado")) return "pagado"
  if (estados.every((estado) => estado !== "estimado")) return "pendiente"
  return "estimado"
}

// Los sin día van al final; con el mismo día, por nombre
function compararVencimientos(a, b) {
  if (a.dia !== b.dia) {
    if (a.dia === null) return 1
    if (b.dia === null) return -1
    return a.dia - b.dia
  }
  return a.nombre.localeCompare(b.nombre, "es")
}

// Arma la lista de "qué hay que pagar y cuándo":
// - lo que se paga desde una cuenta es un vencimiento propio, con su día;
// - lo que se paga con tarjeta no se paga suelto: se junta en el resumen de esa tarjeta,
//   que vence el día guardado en el mes (diasResumen), o null si todavía no se cargó.
export function armarVencimientos(items, diasResumen = {}) {
  const vencimientos = []
  const gastosPorTarjeta = new Map()

  for (const item of items) {
    if (esTarjeta(item.medioPago)) {
      if (!gastosPorTarjeta.has(item.medioPago)) gastosPorTarjeta.set(item.medioPago, [])
      gastosPorTarjeta.get(item.medioPago).push(item)
    } else {
      vencimientos.push({ tipo: "gasto", id: item.id, nombre: item.nombre, dia: item.vence, item, estado: estadoDelItem(item) })
    }
  }

  for (const [medioPago, gastos] of gastosPorTarjeta) {
    vencimientos.push({
      tipo: "resumen",
      id: `resumen-${medioPago}`,
      nombre: nombreDelResumen(medioPago),
      medioPago,
      dia: diasResumen[medioPago] ?? null,
      items: [...gastos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
      estado: estadoDelResumen(gastos),
    })
  }

  return vencimientos.sort(compararVencimientos)
}

// Para ver de un vistazo qué falta: arriba lo que hay que pagar, abajo lo ya pagado.
// filter mantiene el orden que traía la lista, así cada parte sigue ordenada por día.
export function separarPorPagar(vencimientos) {
  return {
    porPagar: vencimientos.filter((vencimiento) => vencimiento.estado !== "pagado"),
    pagados: vencimientos.filter((vencimiento) => vencimiento.estado === "pagado"),
  }
}

// ---- Para ordenar la pantalla del mes ----

// Dentro de un resumen de tarjeta, cada gasto va en un grupo:
//   "fijos": vino de la plantilla (Netflix, seguros… se debitan solos todos los meses);
//   "cuotas": una compra en cuotas (o un gasto importado que dice "(cuota 3 de 6)" en el nombre);
//   "otros": lo demás (consumos sueltos).
const CUOTA_EN_EL_NOMBRE = /\(cuota \d+ de \d+\)/i

export function grupoDelGastoDeTarjeta(item) {
  if (item.origen === "plantilla") return "fijos"
  if (item.origen === "compra" || CUOTA_EN_EL_NOMBRE.test(item.nombre)) return "cuotas"
  return "otros"
}

const GRUPOS_DEL_RESUMEN = [
  { id: "fijos", titulo: "Fijos" },
  { id: "cuotas", titulo: "Cuotas" },
  { id: "otros", titulo: "Otros consumos" },
]

// Los gastos de un resumen separados en grupos, en ese orden. Los grupos vacíos no aparecen.
// Devuelve [{ id, titulo, items }]; cada grupo mantiene el orden que traían los items.
export function agruparGastosDelResumen(items) {
  return GRUPOS_DEL_RESUMEN.map((grupo) => ({
    ...grupo,
    items: items.filter((item) => grupoDelGastoDeTarjeta(item) === grupo.id),
  })).filter((grupo) => grupo.items.length > 0)
}

// Cuántos dólares tiene un resumen (centavos de dólar): lo que hay que comprar para pagarlo
// con dólares en cuenta, sin impuestos. Cuenta todos los gastos en dólares del resumen,
// aunque después se repartan: a la tarjeta se le paga el total.
export function dolaresDelResumen(items) {
  return items.filter((item) => item.moneda === "USD").reduce((suma, item) => suma + montoDelItem(item), 0)
}

// Los servicios de las casas (Camuzzi y Servicoop de Sauco y Duraznillo) van en su propio bloque:
// son los gastos con casa que se pagan desde una cuenta (con tarjeta quedarían dentro del resumen).
export function esServicioDeCasa(vencimiento) {
  return vencimiento.tipo === "gasto" && Boolean(vencimiento.item.casa)
}

// Revisa que un gasto del mes leído de Firestore se pueda mostrar y sumar sin romper la pantalla
// (mismo motivo que esGastoFijoMostrable: Firestore muestra los cambios antes de que el servidor los apruebe).
export function esItemMostrable(item) {
  const esCentavos = (valor) => Number.isInteger(valor) && valor > 0
  return (
    typeof item.nombre === "string" &&
    item.nombre.length > 0 &&
    MONEDAS.includes(item.moneda) &&
    esCentavos(item.montoEstimado) &&
    (item.montoReal === null || esCentavos(item.montoReal)) &&
    // Las cuotas de tarjeta no tienen día propio (vence con el resumen): null solo vale con tarjeta
    ((item.vence === null && esTarjeta(item.medioPago)) ||
      (Number.isInteger(item.vence) && item.vence >= 1 && item.vence <= 31)) &&
    typeof item.pagado === "boolean"
  )
}

// Qué gastos fijos van al mes nuevo y con qué estimado. Para cada gasto fijo ACTIVO:
// - si en el mes anterior ya tenía monto real (en la misma moneda), ese es el estimado: "mes-anterior";
// - si no (no existía, seguía Estimado o cambió de moneda), usa el monto de la plantilla: "plantilla".
// El monto de la plantilla no se cambia: esto solo decide el estimado del mes nuevo.
// Devuelve [{ gastoFijo, montoEstimado, origenMonto }], en el mismo orden que gastosFijos.
export function proponerGastosDelMes({ gastosFijos, itemsMesAnterior = [] }) {
  return gastosFijos
    .filter((gasto) => gasto.activo)
    .map((gasto) => {
      const anterior = itemsMesAnterior.find((item) => item.gastoFijoId === gasto.id)
      const sirveElReal = anterior && anterior.montoReal != null && anterior.moneda === gasto.moneda
      return sirveElReal
        ? { gastoFijo: gasto, montoEstimado: anterior.montoReal, origenMonto: "mes-anterior" }
        : { gastoFijo: gasto, montoEstimado: gasto.montoEstimado, origenMonto: "plantilla" }
    })
}

// Copia de "origen" solo los campos que tiene: Firestore no acepta undefined,
// y las reglas no aceptan null en casa, pagaQuien ni reparto
function soloLosQueTienen(origen, campos) {
  return Object.fromEntries(campos.filter((campo) => origen[campo] !== undefined).map((campo) => [campo, origen[campo]]))
}

// Arma un mes nuevo a partir de los gastos fijos, las compras en cuotas y los cobros fijos:
// - cada gasto fijo activo que no se destildó (excluidos = ids de gastos fijos) se copia como
//   un gasto del mes, Estimado y sin pagar, con el estimado que elige proponerGastosDelMes;
// - cada cuota que cae en el mes (mesId) y no se destildó (cuotasExcluidas = ids de compras) entra
//   como un gasto de su tarjeta, "cuota 9 de 12", sin día propio (vence con el resumen) y
//   Pendiente: el monto de una cuota ya se conoce, así que montoReal arranca con ese monto;
// - casa, quién paga y reparto se copian del gasto fijo; de las compras, solo el reparto;
// - los cobros fijos activos que no se destildaron (cobrosExcluidos = ids) se copian al mes,
//   así el historial no cambia si después se actualiza el alquiler; cobradoMauri arranca en false;
// - el dólar de tarjeta de hoy queda guardado como el del mes (null si todavía no se cargó);
// - los días de vencimiento de los resúmenes se copian del mes anterior, si existe;
// - los gastos de cuenta que el mes anterior se pagaron con tarjeta entran al resumen de esa tarjeta
//   (ver pagoConTarjeta.js). Vienen con un id fijo: "id" no es un campo, es el id del documento.
// Devuelve los datos listos para guardar; la fecha de creación la pone Firestore al guardar.
export function armarMes({
  mesId,
  gastosFijos,
  dolarTarjeta,
  mesAnterior,
  itemsMesAnterior = [],
  excluidos = [],
  compras = [],
  cuotasExcluidas = [],
  cobrosFijos = [],
  cobrosExcluidos = [],
}) {
  const deLaPlantilla = proponerGastosDelMes({ gastosFijos, itemsMesAnterior })
    .filter(({ gastoFijo }) => !excluidos.includes(gastoFijo.id))
    .map(({ gastoFijo: gasto, montoEstimado }) => ({
      origen: "plantilla",
      gastoFijoId: gasto.id,
      nombre: gasto.nombre,
      categoria: gasto.categoria,
      moneda: gasto.moneda,
      montoEstimado,
      montoReal: null,
      vence: gasto.diaVencimiento,
      medioPago: gasto.medioPago,
      pagado: false,
      ...soloLosQueTienen(gasto, ["casa", "pagaQuien", "reparto"]),
    }))

  const cuotas = (compras.length > 0 ? cuotasDelMes(compras, mesId) : [])
    .filter(({ compra }) => !cuotasExcluidas.includes(compra.id))
    .map(({ compra, numero }) => ({
      origen: "compra",
      compraId: compra.id,
      cuota: numero,
      cuotas: compra.cuotas,
      nombre: compra.descripcion,
      categoria: compra.categoria,
      moneda: compra.moneda,
      montoEstimado: compra.montoCuota,
      montoReal: compra.montoCuota,
      vence: null,
      medioPago: compra.tarjeta,
      pagado: false,
      ...soloLosQueTienen(compra, ["reparto"]),
    }))

  const conTarjeta = gastosConTarjetaDelMesAnterior(itemsMesAnterior, mesId)
  const items = [...deLaPlantilla, ...cuotas, ...conTarjeta]

  return {
    mes: {
      dolarTarjeta: dolarTarjeta ?? null,
      diasResumen: { ...(mesAnterior?.diasResumen ?? {}) },
      cobros: cobrosFijos
        .filter((cobro) => cobro.activo && !cobrosExcluidos.includes(cobro.id))
        .map(({ nombre, persona, monto }) => ({ nombre, persona, monto })),
      cobradoMauri: false,
    },
    items,
  }
}
