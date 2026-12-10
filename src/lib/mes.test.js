import { describe, expect, it } from "vitest"
import {
  agruparGastosDelResumen,
  armarMes,
  armarVencimientos,
  calcularTotalesMes,
  cuentaEnMisTotales,
  dolaresDelResumen,
  esItemMostrable,
  esServicioDeCasa,
  estadoDelItem,
  loPagaIna,
  montoDelItem,
  montoEnPesos,
  proponerGastosDelMes,
  separarPorPagar,
  vencimientosDeIna,
} from "./mes"

const DOLAR = 152500 // $ 1.525

// Un gasto del mes con lo mínimo que usan los cálculos
function item(cambios = {}) {
  return {
    nombre: "Internet",
    moneda: "ARS",
    montoEstimado: 3880000, // $ 38.800
    montoReal: null,
    medioPago: "cuenta-bbva",
    pagado: false,
    ...cambios,
  }
}

describe("estadoDelItem", () => {
  it("sin monto real es Estimado", () => {
    expect(estadoDelItem(item())).toBe("estimado")
  })

  it("con monto real y sin pagar es Pendiente", () => {
    expect(estadoDelItem(item({ montoReal: 4000000 }))).toBe("pendiente")
  })

  it("pagado es Pagado, tenga o no monto real", () => {
    expect(estadoDelItem(item({ montoReal: 4000000, pagado: true }))).toBe("pagado")
    expect(estadoDelItem(item({ pagado: true }))).toBe("pagado")
  })
})

describe("montoDelItem", () => {
  it("usa el estimado mientras no hay monto real", () => {
    expect(montoDelItem(item())).toBe(3880000)
  })

  it("usa el real cuando ya está cargado, aunque sea menor", () => {
    expect(montoDelItem(item({ montoReal: 3500000 }))).toBe(3500000)
  })
})

describe("montoEnPesos", () => {
  it("devuelve los pesos tal cual", () => {
    expect(montoEnPesos(item(), DOLAR)).toBe(3880000)
  })

  it("pasa los dólares a pesos con el dólar del mes", () => {
    // US$ 13,26 × $ 1.525 = $ 20.221,50
    expect(montoEnPesos(item({ moneda: "USD", montoEstimado: 1326 }), DOLAR)).toBe(2022150)
  })

  it("en dólares sin cotización devuelve null", () => {
    expect(montoEnPesos(item({ moneda: "USD", montoEstimado: 1326 }), null)).toBeNull()
  })
})

describe("calcularTotalesMes", () => {
  const items = [
    item({ nombre: "Internet", montoReal: 4000000, pagado: true }), // $ 40.000 pagado, cuenta
    item({ nombre: "Luz", montoEstimado: 2000000 }), // $ 20.000 estimado, cuenta
    item({ nombre: "Netflix", moneda: "USD", montoEstimado: 1326, medioPago: "tarjeta-mp" }), // $ 20.221,50
    item({ nombre: "Seguro", montoEstimado: 5000000, medioPago: "tarjeta-bbva" }), // $ 50.000
  ]

  it("calcula total, pagado y lo que falta pagar", () => {
    const totales = calcularTotalesMes(items, DOLAR)
    expect(totales.total).toBe(13022150) // 40.000 + 20.000 + 20.221,50 + 50.000
    expect(totales.pagado).toBe(4000000)
    expect(totales.faltaPagar).toBe(9022150)
    expect(totales.faltaCotizacion).toBe(false)
  })

  it("suma aparte lo de cada tarjeta", () => {
    expect(calcularTotalesMes(items, DOLAR).porTarjeta).toEqual({
      "tarjeta-bbva": 5000000,
      "tarjeta-mp": 2022150,
    })
  })

  it("falta pagar más pagado siempre da el total", () => {
    const { total, pagado, faltaPagar } = calcularTotalesMes(items, DOLAR)
    expect(pagado + faltaPagar).toBe(total)
  })

  it("si hay dólares y el mes no tiene cotización, avisa y no los suma a los pesos", () => {
    const totales = calcularTotalesMes(items, null)
    expect(totales.faltaCotizacion).toBe(true)
    expect(totales.total).toBe(11000000) // solo los pesos
  })

  it("los dólares sin convertir se devuelven aparte, para mostrarlos igual", () => {
    const conUnoPagado = [...items, item({ nombre: "Spotify", moneda: "USD", montoEstimado: 674, pagado: true })]
    expect(calcularTotalesMes(conUnoPagado, null).sinConvertir).toEqual({
      total: 2000, // US$ 13,26 + US$ 6,74
      pagado: 674,
      faltaPagar: 1326,
    })
  })

  it("con cotización no queda nada sin convertir", () => {
    expect(calcularTotalesMes(items, DOLAR).sinConvertir).toEqual({ total: 0, pagado: 0, faltaPagar: 0 })
  })

  it("con el mes vacío todo da cero", () => {
    expect(calcularTotalesMes([], DOLAR)).toEqual({
      total: 0,
      pagado: 0,
      faltaPagar: 0,
      porTarjeta: {},
      faltaCotizacion: false,
      sinConvertir: { total: 0, pagado: 0, faltaPagar: 0 },
    })
  })
})

describe("armarVencimientos", () => {
  const DIAS_RESUMEN = { "tarjeta-bbva": 8, "tarjeta-mp": 12 }

  const items = [
    item({ id: "internet", nombre: "Internet", vence: 10, medioPago: "cuenta-bbva" }),
    item({ id: "luz", nombre: "Luz", vence: 3, medioPago: "cuenta-mp" }),
    item({ id: "seguro", nombre: "Seguro", vence: 20, medioPago: "tarjeta-bbva" }),
    item({ id: "netflix", nombre: "Netflix", vence: 15, medioPago: "tarjeta-mp", moneda: "USD", montoEstimado: 1326 }),
    item({ id: "spotify", nombre: "Spotify", vence: 5, medioPago: "tarjeta-mp", moneda: "USD", montoEstimado: 674 }),
  ]

  it("cada gasto de cuenta es un vencimiento; lo de tarjeta se junta en su resumen", () => {
    const vencimientos = armarVencimientos(items, DIAS_RESUMEN)
    expect(vencimientos.map((v) => v.id)).toEqual([
      "luz", // día 3
      "resumen-tarjeta-bbva", // día 8 (el día del resumen, no el de Seguro)
      "internet", // día 10
      "resumen-tarjeta-mp", // día 12
    ])
  })

  it("el resumen lleva nombre, día y sus gastos ordenados por nombre", () => {
    const resumenMp = armarVencimientos(items, DIAS_RESUMEN).find((v) => v.id === "resumen-tarjeta-mp")
    expect(resumenMp).toMatchObject({ tipo: "resumen", nombre: "Resumen Mercado Pago", medioPago: "tarjeta-mp", dia: 12 })
    expect(resumenMp.items.map((i) => i.nombre)).toEqual(["Netflix", "Spotify"])
  })

  it("un gasto de cuenta lleva su propio día", () => {
    const luz = armarVencimientos(items, DIAS_RESUMEN).find((v) => v.id === "luz")
    expect(luz).toMatchObject({ tipo: "gasto", dia: 3, item: { nombre: "Luz" } })
  })

  it("si un resumen todavía no tiene día, va al final", () => {
    const vencimientos = armarVencimientos(items, { "tarjeta-mp": 12 })
    expect(vencimientos.at(-1)).toMatchObject({ id: "resumen-tarjeta-bbva", dia: null })
  })

  it("no arma resúmenes de tarjetas sin gastos", () => {
    const soloCuentas = items.filter((i) => i.medioPago.startsWith("cuenta"))
    expect(armarVencimientos(soloCuentas, DIAS_RESUMEN).every((v) => v.tipo === "gasto")).toBe(true)
  })

  describe("estado del resumen", () => {
    function estadoDelResumen(cambiosNetflix, cambiosSpotify) {
      const deTarjeta = [
        item({ nombre: "Netflix", medioPago: "tarjeta-mp", ...cambiosNetflix }),
        item({ nombre: "Spotify", medioPago: "tarjeta-mp", ...cambiosSpotify }),
      ]
      return armarVencimientos(deTarjeta, DIAS_RESUMEN)[0].estado
    }

    it("es Pagado solo si todos sus gastos están pagados", () => {
      expect(estadoDelResumen({ pagado: true }, { pagado: true })).toBe("pagado")
      expect(estadoDelResumen({ pagado: true }, {})).not.toBe("pagado")
    })

    it("es Pendiente si todos tienen monto real (o ya están pagados)", () => {
      expect(estadoDelResumen({ montoReal: 100 }, { montoReal: 200 })).toBe("pendiente")
      expect(estadoDelResumen({ pagado: true }, { montoReal: 200 })).toBe("pendiente")
    })

    it("es Estimado si a alguno le falta el monto real", () => {
      expect(estadoDelResumen({ montoReal: 100 }, {})).toBe("estimado")
    })
  })

  it("un gasto de cuenta también lleva su estado", () => {
    const conPagos = [item({ id: "luz", vence: 3, pagado: true }), item({ id: "gas", vence: 4, montoReal: 100 })]
    const [luz, gas] = armarVencimientos(conPagos, DIAS_RESUMEN)
    expect(luz.estado).toBe("pagado")
    expect(gas.estado).toBe("pendiente")
  })
})

describe("separarPorPagar", () => {
  const DIAS_RESUMEN = { "tarjeta-mp": 12 }

  const items = [
    item({ id: "luz", nombre: "Luz", vence: 3, pagado: true }),
    item({ id: "gas", nombre: "Gas", vence: 5 }),
    item({ id: "internet", nombre: "Internet", vence: 10, montoReal: 100 }),
    item({ id: "agua", nombre: "Agua", vence: 20, pagado: true }),
    // El resumen tiene un gasto pagado y otro no: todavía hay que pagarlo
    item({ id: "netflix", nombre: "Netflix", medioPago: "tarjeta-mp", pagado: true }),
    item({ id: "spotify", nombre: "Spotify", medioPago: "tarjeta-mp" }),
  ]

  it("separa lo que falta pagar de lo ya pagado, cada parte en orden de día", () => {
    const { porPagar, pagados } = separarPorPagar(armarVencimientos(items, DIAS_RESUMEN))
    expect(porPagar.map((v) => v.id)).toEqual(["gas", "internet", "resumen-tarjeta-mp"])
    expect(pagados.map((v) => v.id)).toEqual(["luz", "agua"])
  })

  it("un resumen pasa a pagados recién cuando están pagados todos sus gastos", () => {
    const todoPagado = items.map((i) => ({ ...i, pagado: true }))
    const { porPagar, pagados } = separarPorPagar(armarVencimientos(todoPagado, DIAS_RESUMEN))
    expect(porPagar).toEqual([])
    expect(pagados.map((v) => v.id)).toContain("resumen-tarjeta-mp")
  })

  it("sin vencimientos devuelve las dos listas vacías", () => {
    expect(separarPorPagar([])).toEqual({ porPagar: [], pagados: [] })
  })
})

describe("armarMes", () => {
  const gastosFijos = [
    { id: "g1", nombre: "Internet", categoria: "Servicios", moneda: "ARS", montoEstimado: 3880000,
      diaVencimiento: 10, medioPago: "cuenta-bbva", activo: true },
    { id: "g2", nombre: "Netflix", categoria: "Suscripciones", moneda: "USD", montoEstimado: 1326,
      diaVencimiento: 15, medioPago: "tarjeta-mp", activo: true },
    { id: "g3", nombre: "Gimnasio", categoria: "Personal", moneda: "ARS", montoEstimado: 2500000,
      diaVencimiento: 1, medioPago: "cuenta-mp", activo: false },
  ]

  it("copia solo los gastos fijos activos, como Estimado y sin pagar", () => {
    const { items } = armarMes({ gastosFijos, dolarTarjeta: DOLAR, mesAnterior: null })
    expect(items).toEqual([
      { origen: "plantilla", gastoFijoId: "g1", nombre: "Internet", categoria: "Servicios", moneda: "ARS",
        montoEstimado: 3880000, montoReal: null, vence: 10, medioPago: "cuenta-bbva", pagado: false },
      { origen: "plantilla", gastoFijoId: "g2", nombre: "Netflix", categoria: "Suscripciones", moneda: "USD",
        montoEstimado: 1326, montoReal: null, vence: 15, medioPago: "tarjeta-mp", pagado: false },
    ])
    expect(items.every((i) => estadoDelItem(i) === "estimado")).toBe(true)
  })

  it("guarda el dólar de tarjeta de hoy como el del mes", () => {
    expect(armarMes({ gastosFijos, dolarTarjeta: DOLAR, mesAnterior: null }).mes.dolarTarjeta).toBe(DOLAR)
  })

  it("si todavía no hay dólar de tarjeta, el mes queda sin cotización (null)", () => {
    expect(armarMes({ gastosFijos, dolarTarjeta: undefined, mesAnterior: null }).mes.dolarTarjeta).toBeNull()
  })

  it("copia los días de los resúmenes del mes anterior", () => {
    const mesAnterior = { dolarTarjeta: 140000, diasResumen: { "tarjeta-bbva": 8, "tarjeta-mp": 12 } }
    expect(armarMes({ gastosFijos, dolarTarjeta: DOLAR, mesAnterior }).mes.diasResumen).toEqual({
      "tarjeta-bbva": 8,
      "tarjeta-mp": 12,
    })
  })

  it("sin mes anterior, los resúmenes arrancan sin día", () => {
    expect(armarMes({ gastosFijos, dolarTarjeta: DOLAR, mesAnterior: null }).mes.diasResumen).toEqual({})
  })
})

describe("proponerGastosDelMes (último monto real como estimado)", () => {
  const gastosFijos = [
    { id: "g1", nombre: "Internet", moneda: "ARS", montoEstimado: 3880000, activo: true },
    { id: "g2", nombre: "Netflix", moneda: "USD", montoEstimado: 1326, activo: true },
    { id: "g3", nombre: "Gimnasio", moneda: "ARS", montoEstimado: 2500000, activo: false },
  ]

  it("sin mes anterior, cada gasto activo usa el monto de la plantilla", () => {
    expect(proponerGastosDelMes({ gastosFijos })).toEqual([
      { gastoFijo: gastosFijos[0], montoEstimado: 3880000, origenMonto: "plantilla" },
      { gastoFijo: gastosFijos[1], montoEstimado: 1326, origenMonto: "plantilla" },
    ])
  })

  it("si el mes anterior tiene el monto real, lo usa como estimado", () => {
    const itemsMesAnterior = [item({ gastoFijoId: "g1", montoReal: 4000000 })]
    expect(proponerGastosDelMes({ gastosFijos, itemsMesAnterior })[0]).toMatchObject({
      montoEstimado: 4000000,
      origenMonto: "mes-anterior",
    })
  })

  it("si en el mes anterior seguía Estimado, usa la plantilla (no el estimado viejo)", () => {
    const itemsMesAnterior = [item({ gastoFijoId: "g1", montoEstimado: 3000000, montoReal: null })]
    expect(proponerGastosDelMes({ gastosFijos, itemsMesAnterior })[0]).toMatchObject({
      montoEstimado: 3880000,
      origenMonto: "plantilla",
    })
  })

  it("en dólares usa el real en dólares", () => {
    const itemsMesAnterior = [item({ gastoFijoId: "g2", moneda: "USD", montoReal: 1450 })]
    expect(proponerGastosDelMes({ gastosFijos, itemsMesAnterior })[1]).toMatchObject({
      montoEstimado: 1450,
      origenMonto: "mes-anterior",
    })
  })

  it("si el gasto cambió de moneda, no usa el real viejo (sería otra moneda)", () => {
    const itemsMesAnterior = [item({ gastoFijoId: "g2", moneda: "ARS", montoReal: 2000000 })]
    expect(proponerGastosDelMes({ gastosFijos, itemsMesAnterior })[1]).toMatchObject({
      montoEstimado: 1326,
      origenMonto: "plantilla",
    })
  })

  it("los gastos cargados a mano en el mes anterior no se copian", () => {
    const itemsMesAnterior = [item({ origen: "manual", nombre: "Regalo", montoReal: 999 })]
    expect(proponerGastosDelMes({ gastosFijos, itemsMesAnterior })).toHaveLength(2)
  })
})

describe("armarMes con mes anterior y gastos destildados", () => {
  const gastosFijos = [
    { id: "g1", nombre: "Internet", categoria: "Servicios", moneda: "ARS", montoEstimado: 3880000,
      diaVencimiento: 10, medioPago: "cuenta-bbva", activo: true },
    { id: "g2", nombre: "Netflix", categoria: "Suscripciones", moneda: "USD", montoEstimado: 1326,
      diaVencimiento: 15, medioPago: "tarjeta-mp", activo: true },
  ]

  it("usa el último monto real como estimado y arranca Estimado", () => {
    const itemsMesAnterior = [item({ gastoFijoId: "g1", montoReal: 4000000, pagado: true })]
    const { items } = armarMes({ gastosFijos, dolarTarjeta: DOLAR, mesAnterior: null, itemsMesAnterior })
    expect(items[0]).toMatchObject({ gastoFijoId: "g1", montoEstimado: 4000000, montoReal: null, pagado: false })
  })

  it("deja afuera los gastos destildados", () => {
    const { items } = armarMes({ gastosFijos, dolarTarjeta: DOLAR, mesAnterior: null, excluidos: ["g2"] })
    expect(items.map((i) => i.gastoFijoId)).toEqual(["g1"])
  })
})

describe("armarMes con compras en cuotas", () => {
  const compras = [
    { id: "heladera", descripcion: "Heladera", categoria: "Casa", tarjeta: "tarjeta-bbva", moneda: "ARS",
      montoCuota: 5000000, cuotas: 12, primeraCuota: "2026-04", activo: true },
    { id: "curso", descripcion: "Curso", categoria: "Personal", tarjeta: "tarjeta-mp", moneda: "USD",
      montoCuota: 2000, cuotas: 3, primeraCuota: "2027-01", activo: true },
    { id: "pausada", descripcion: "Pausada", categoria: "Otros", tarjeta: "tarjeta-mp", moneda: "ARS",
      montoCuota: 100, cuotas: 12, primeraCuota: "2026-01", activo: false },
  ]

  it("suma las cuotas que caen ese mes, como gasto de su tarjeta y sin día propio", () => {
    const { items } = armarMes({ mesId: "2026-12", gastosFijos: [], dolarTarjeta: DOLAR, mesAnterior: null, compras })
    expect(items).toEqual([
      { origen: "compra", compraId: "heladera", cuota: 9, cuotas: 12, nombre: "Heladera", categoria: "Casa",
        moneda: "ARS", montoEstimado: 5000000, montoReal: 5000000, vence: null, medioPago: "tarjeta-bbva",
        pagado: false },
    ])
  })

  it("las cuotas arrancan Pendiente: su monto ya se conoce", () => {
    const { items } = armarMes({ mesId: "2026-12", gastosFijos: [], dolarTarjeta: DOLAR, mesAnterior: null, compras })
    expect(estadoDelItem(items[0])).toBe("pendiente")
  })

  it("deja afuera las cuotas destildadas y las compras desactivadas", () => {
    const { items } = armarMes({
      mesId: "2027-01", gastosFijos: [], dolarTarjeta: DOLAR, mesAnterior: null, compras, cuotasExcluidas: ["heladera"],
    })
    expect(items.map((i) => [i.compraId, i.cuota])).toEqual([["curso", 1]])
  })

  it("los gastos fijos van primero y las cuotas después", () => {
    const gastosFijos = [{ id: "g1", nombre: "Internet", categoria: "Servicios", moneda: "ARS",
      montoEstimado: 3880000, diaVencimiento: 10, medioPago: "cuenta-bbva", activo: true }]
    const { items } = armarMes({ mesId: "2026-12", gastosFijos, dolarTarjeta: DOLAR, mesAnterior: null, compras })
    expect(items.map((i) => i.origen)).toEqual(["plantilla", "compra"])
  })
})

describe("calcularTotalesMes con gastos que paga otra persona", () => {
  it("lo que paga Ina o Mauri no suma en mis totales", () => {
    const items = [
      item({ montoEstimado: 1000000 }),
      item({ montoEstimado: 500000, pagaQuien: "yo" }),
      item({ montoEstimado: 3880000, pagaQuien: "ina" }),
      item({ montoEstimado: 2000000, pagaQuien: "mauri", pagado: true }),
    ]
    const totales = calcularTotalesMes(items, DOLAR)
    expect(totales.total).toBe(1500000)
    expect(totales.faltaPagar).toBe(1500000)
    expect(totales.pagado).toBe(0)
  })
})

describe("armarMes con casas, repartos y cobros fijos", () => {
  const gastosFijos = [
    { id: "g1", nombre: "Servicoop", categoria: "Servicios", moneda: "ARS", montoEstimado: 2000000,
      diaVencimiento: 10, medioPago: "cuenta-mp", activo: true, casa: "sauco", pagaQuien: "yo",
      reparto: { persona: "mauri", porcentaje: 100 } },
    { id: "g2", nombre: "Viejo", categoria: "Otros", moneda: "ARS", montoEstimado: 100000,
      diaVencimiento: 5, medioPago: "cuenta-mp", activo: true },
  ]
  const compras = [
    { id: "c1", descripcion: "Sillón", categoria: "Casa", tarjeta: "tarjeta-bbva", moneda: "ARS",
      montoCuota: 3000000, cuotas: 6, primeraCuota: "2027-01", activo: true, reparto: { persona: "ina", porcentaje: 50 } },
  ]
  const cobrosFijos = [
    { id: "alquiler", nombre: "Alquiler Sauco", persona: "mauri", monto: 50000000, activo: true },
    { id: "viejo", nombre: "Cobro viejo", persona: "ina", monto: 100, activo: false },
  ]
  const armar = (extra = {}) =>
    armarMes({ mesId: "2027-01", gastosFijos, dolarTarjeta: DOLAR, mesAnterior: null, compras, cobrosFijos, ...extra })

  it("copia casa, quién paga y reparto del gasto fijo", () => {
    expect(armar().items[0]).toMatchObject({
      casa: "sauco",
      pagaQuien: "yo",
      reparto: { persona: "mauri", porcentaje: 100 },
    })
  })

  it("un gasto fijo sin esos datos no los lleva (ni undefined)", () => {
    const viejo = armar().items[1]
    expect(Object.keys(viejo)).not.toContain("casa")
    expect(Object.keys(viejo)).not.toContain("pagaQuien")
    expect(Object.keys(viejo)).not.toContain("reparto")
  })

  it("de la compra copia el reparto", () => {
    const cuota = armar().items.find((i) => i.origen === "compra")
    expect(cuota.reparto).toEqual({ persona: "ina", porcentaje: 50 })
    expect(Object.keys(cuota)).not.toContain("casa")
  })

  it("copia los cobros fijos activos al mes, sin el id ni activo", () => {
    expect(armar().mes.cobros).toEqual([{ nombre: "Alquiler Sauco", persona: "mauri", monto: 50000000 }])
    expect(armar().mes.cobradoMauri).toBe(false)
  })

  it("deja afuera los cobros destildados", () => {
    expect(armar({ cobrosExcluidos: ["alquiler"] }).mes.cobros).toEqual([])
  })
})

describe("esItemMostrable", () => {
  it("acepta un item bien formado, con o sin monto real", () => {
    expect(esItemMostrable(item({ vence: 10 }))).toBe(true)
    expect(esItemMostrable(item({ vence: 10, montoReal: 4000000 }))).toBe(true)
  })

  it("acepta una cuota de tarjeta sin día (vence con el resumen), pero no un gasto de cuenta sin día", () => {
    expect(esItemMostrable(item({ vence: null, medioPago: "tarjeta-bbva" }))).toBe(true)
    expect(esItemMostrable(item({ vence: null, medioPago: "cuenta-bbva" }))).toBe(false)
  })

  it("rechaza montos que no son centavos enteros o días inválidos", () => {
    expect(esItemMostrable(item({ vence: 10, montoEstimado: 10.5 }))).toBe(false)
    expect(esItemMostrable(item({ vence: 10, montoReal: 10.5 }))).toBe(false)
    expect(esItemMostrable(item({ vence: 0 }))).toBe(false)
    expect(esItemMostrable(item({ vence: 10, moneda: "EUR" }))).toBe(false)
  })
})

describe("agruparGastosDelResumen (fijos, cuotas y otros dentro de cada tarjeta)", () => {
  const fijo = item({ id: "f", nombre: "Netflix", origen: "plantilla", medioPago: "tarjeta-mp" })
  const cuota = item({ id: "c", nombre: "aspiradora", origen: "compra", medioPago: "tarjeta-mp", cuota: 1, cuotas: 6 })
  const importada = item({ id: "i", nombre: "SOX (cuota 2 de 3)", origen: "manual", medioPago: "tarjeta-bbva" })
  const suelto = item({ id: "s", nombre: "super", origen: "manual", medioPago: "tarjeta-mp" })

  it("pone cada gasto en su grupo: plantilla → fijos, compra o '(cuota x de y)' → cuotas, el resto → otros", () => {
    const grupos = agruparGastosDelResumen([suelto, importada, fijo, cuota])
    expect(grupos.map((g) => [g.id, g.titulo, g.items.map((i) => i.id)])).toEqual([
      ["fijos", "Fijos", ["f"]],
      ["cuotas", "Cuotas", ["i", "c"]],
      ["otros", "Otros consumos", ["s"]],
    ])
  })

  it("no muestra los grupos vacíos", () => {
    expect(agruparGastosDelResumen([fijo]).map((g) => g.id)).toEqual(["fijos"])
    expect(agruparGastosDelResumen([])).toEqual([])
  })
})

describe("dolaresDelResumen (cuántos dólares comprar para pagar la tarjeta)", () => {
  it("suma solo los gastos en dólares, con el monto real si está y si no el estimado", () => {
    const items = [
      item({ moneda: "USD", montoEstimado: 1235, montoReal: null }), // Netflix US$ 12,35
      item({ moneda: "USD", montoEstimado: 2000, montoReal: 2100 }), // Claude: llegó US$ 21
      item({ moneda: "ARS", montoEstimado: 786379 }), // Prime en pesos: no cuenta
    ]
    expect(dolaresDelResumen(items)).toBe(3335)
  })

  it("cuenta también los que se reparten: a la tarjeta se le paga el total", () => {
    expect(dolaresDelResumen([item({ moneda: "USD", montoEstimado: 1235, reparto: { persona: "mauri", porcentaje: 50 } })])).toBe(1235)
  })

  it("sin dólares da 0", () => {
    expect(dolaresDelResumen([item()])).toBe(0)
  })
})

describe("esServicioDeCasa", () => {
  it("es un gasto de cuenta con casa (Camuzzi y Servicoop de Sauco o Duraznillo)", () => {
    const vencimientos = armarVencimientos([
      item({ id: "s", nombre: "camuzzi sauco", casa: "sauco", vence: 12 }),
      item({ id: "i", nombre: "Internet", vence: 10 }),
    ])
    const servicio = vencimientos.find((v) => v.id === "s")
    const internet = vencimientos.find((v) => v.id === "i")
    expect(esServicioDeCasa(servicio)).toBe(true)
    expect(esServicioDeCasa(internet)).toBe(false)
  })

  it("un resumen de tarjeta nunca lo es", () => {
    const [resumen] = armarVencimientos([item({ medioPago: "tarjeta-mp", casa: "sauco", vence: null })])
    expect(esServicioDeCasa(resumen)).toBe(false)
  })
})

describe("lo que paga Ina", () => {
  const seguro = { id: "s", nombre: "seguro Kicks", vence: 20, pagaQuien: "ina" }
  const patente = { id: "p", nombre: "patente Kicks", vence: 5, pagaQuien: "ina" }
  const cuota = { id: "c", nombre: "cuota", vence: null, pagaQuien: "ina" }
  const mio = { id: "m", nombre: "luz", vence: 1, pagaQuien: "yo" }
  const viejo = { id: "v", nombre: "gas", vence: 1 } // sin pagaQuien: lo pagaba yo

  it("loPagaIna solo es verdadero si pagaQuien es ina", () => {
    expect(loPagaIna(seguro)).toBe(true)
    expect(loPagaIna(mio)).toBe(false)
    expect(loPagaIna(viejo)).toBe(false)
    expect(loPagaIna({ pagaQuien: "mauri" })).toBe(false)
  })

  it("vencimientosDeIna los ordena por día, los sin día al final", () => {
    const resultado = vencimientosDeIna([mio, cuota, seguro, viejo, patente])
    expect(resultado.map((v) => v.id)).toEqual(["p", "s", "c"])
    expect(resultado[0]).toEqual({ tipo: "gasto", id: "p", nombre: "patente Kicks", dia: 5, item: patente })
    expect(resultado[2].dia).toBe(null)
  })
})

describe("gastos pagados con tarjeta (conTarjeta)", () => {
  const camuzzi = {
    id: "abc",
    origen: "plantilla",
    gastoFijoId: "f1",
    nombre: "camuzzi sauco",
    categoria: "Servicios",
    moneda: "ARS",
    montoEstimado: 7829930,
    montoReal: 8000000,
    vence: 12,
    medioPago: "cuenta-bbva",
    pagado: true,
    conTarjeta: "tarjeta-mp",
  }

  it("no suman en mis totales del mes", () => {
    expect(cuentaEnMisTotales(camuzzi)).toBe(false)
    expect(cuentaEnMisTotales({ ...camuzzi, conTarjeta: undefined })).toBe(true)
    expect(calcularTotalesMes([camuzzi], 152500).total).toBe(0)
  })

  it("el mes siguiente entran al resumen de esa tarjeta, con id fijo", () => {
    const { items } = armarMes({ mesId: "2027-01", gastosFijos: [], dolarTarjeta: null, itemsMesAnterior: [camuzzi] })
    expect(items).toEqual([
      expect.objectContaining({
        id: "con-tarjeta-abc",
        origen: "manual",
        nombre: "camuzzi sauco (de diciembre)",
        medioPago: "tarjeta-mp",
        montoReal: 8000000,
      }),
    ])
    expect(calcularTotalesMes(items, 152500).total).toBe(8000000)
  })
})
