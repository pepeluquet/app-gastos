import { describe, expect, it } from "vitest"
import { deudaDelItem, gastosPorCasa, ordenarFilasPorServicio, parteDeLaPersona, repartoSugerido, resumenConPersona } from "./repartos"

const DOLAR = 152500 // $ 1.525

function item(cambios = {}) {
  return {
    nombre: "Luz",
    moneda: "ARS",
    montoEstimado: 1000000, // $ 10.000
    montoReal: null,
    pagado: false,
    ...cambios,
  }
}

describe("repartoSugerido", () => {
  it("Sauco: 100 % Mauri; Duraznillo: 50 % Ina; sin casa: nada", () => {
    expect(repartoSugerido("sauco")).toEqual({ persona: "mauri", porcentaje: 100 })
    expect(repartoSugerido("duraznillo")).toEqual({ persona: "ina", porcentaje: 50 })
    expect(repartoSugerido(undefined)).toBeNull()
  })
})

describe("parteDeLaPersona", () => {
  it("por porcentaje, redondeado al centavo", () => {
    expect(parteDeLaPersona(1000000, { persona: "ina", porcentaje: 50 })).toBe(500000)
    expect(parteDeLaPersona(1001, { persona: "ina", porcentaje: 50 })).toBe(501)
  })

  it("monto fijo: Internet $ 38.800, a Ina le tocan $ 15.000", () => {
    expect(parteDeLaPersona(3880000, { persona: "ina", monto: 1500000 })).toBe(1500000)
  })

  it("el monto fijo no se pasa del total", () => {
    expect(parteDeLaPersona(1000000, { persona: "ina", monto: 1500000 })).toBe(1000000)
  })

  it("sin reparto, 0", () => {
    expect(parteDeLaPersona(1000000, undefined)).toBe(0)
  })
})

describe("deudaDelItem", () => {
  it("pagué yo: la persona me debe su parte", () => {
    const luz = item({ reparto: { persona: "ina", porcentaje: 50 } })
    expect(deudaDelItem(luz, DOLAR)).toEqual({ persona: "ina", meDebe: 500000 })
  })

  it("si no dice quién paga, pagué yo", () => {
    const luz = item({ pagaQuien: undefined, reparto: { persona: "mauri", porcentaje: 100 } })
    expect(deudaDelItem(luz, DOLAR)).toEqual({ persona: "mauri", meDebe: 1000000 })
  })

  it("pagó Ina: le debo lo que me toca a mí", () => {
    const internet = item({ montoEstimado: 3880000, pagaQuien: "ina", reparto: { persona: "ina", monto: 1500000 } })
    expect(deudaDelItem(internet, DOLAR)).toEqual({ persona: "ina", leDebo: 2380000 })
  })

  it("usa el monto real si ya está cargado", () => {
    const luz = item({ montoReal: 1200000, reparto: { persona: "ina", porcentaje: 50 } })
    expect(deudaDelItem(luz, DOLAR)).toEqual({ persona: "ina", meDebe: 600000 })
  })

  it("en dólares se pasa a pesos con el dólar del mes", () => {
    // Netflix US$ 13,26 a medias con Mauri: le toca US$ 6,63 = $ 10.110,75
    const netflix = item({ moneda: "USD", montoEstimado: 1326, reparto: { persona: "mauri", porcentaje: 50 } })
    expect(deudaDelItem(netflix, DOLAR)).toEqual({ persona: "mauri", meDebe: 1011075 })
  })

  it("en dólares sin cotización avisa que falta el dólar", () => {
    const netflix = item({ moneda: "USD", montoEstimado: 1326, reparto: { persona: "mauri", porcentaje: 50 } })
    expect(deudaDelItem(netflix, null)).toEqual({ persona: "mauri", faltaDolar: true })
  })

  it("sin reparto, o si la parte que se debe es 0, no hay deuda", () => {
    expect(deudaDelItem(item(), DOLAR)).toBeNull()
    // Pagó Mauri algo que es 100 % de él: no le debo nada
    const deMauri = item({ pagaQuien: "mauri", reparto: { persona: "mauri", porcentaje: 100 } })
    expect(deudaDelItem(deMauri, DOLAR)).toBeNull()
  })

  it("si pagó otra persona que la del reparto, no entra en mis cuentas", () => {
    const raro = item({ pagaQuien: "mauri", reparto: { persona: "ina", porcentaje: 50 } })
    expect(deudaDelItem(raro, DOLAR)).toBeNull()
  })
})

describe("resumenConPersona", () => {
  const items = [
    item({ nombre: "Luz Duraznillo", casa: "duraznillo", reparto: { persona: "ina", porcentaje: 50 } }), // Ina me debe 5.000
    item({ nombre: "Internet", montoEstimado: 3880000, pagaQuien: "ina", reparto: { persona: "ina", monto: 1500000 } }), // le debo 23.800
    item({ nombre: "Servicoop Sauco", casa: "sauco", montoEstimado: 2000000, reparto: { persona: "mauri", porcentaje: 100 } }),
    item({ nombre: "Netflix", moneda: "USD", montoEstimado: 1326, reparto: { persona: "mauri", porcentaje: 50 } }),
    item({ nombre: "Autocrédito", montoEstimado: 9000000 }), // sin reparto: no aparece
  ]
  const cobros = [{ nombre: "Alquiler Sauco", persona: "mauri", monto: 50000000 }]

  it("compartidos con Ina: las dos columnas y el saldo (negativo: le debo)", () => {
    const resumen = resumenConPersona({ items, persona: "ina", dolarDelMes: DOLAR, cobros })
    expect(resumen.meDebe.map(({ item: i, monto }) => [i.nombre, monto])).toEqual([["Luz Duraznillo", 500000]])
    expect(resumen.leDebo.map(({ item: i, monto }) => [i.nombre, monto])).toEqual([["Internet", 2380000]])
    expect(resumen.cobros).toEqual([])
    expect(resumen.saldo).toBe(500000 - 2380000)
  })

  it("a cobrarle a Mauri: alquiler + Sauco + su parte de Netflix", () => {
    const resumen = resumenConPersona({ items, persona: "mauri", dolarDelMes: DOLAR, cobros })
    expect(resumen.cobros).toEqual([{ nombre: "Alquiler Sauco", monto: 50000000 }])
    expect(resumen.totalMeDebe).toBe(2000000 + 1011075)
    expect(resumen.saldo).toBe(50000000 + 2000000 + 1011075)
  })

  it("sin dólar del mes, Netflix queda aparte y no se suma", () => {
    const resumen = resumenConPersona({ items, persona: "mauri", dolarDelMes: null, cobros })
    expect(resumen.sinDolar.map((i) => i.nombre)).toEqual(["Netflix"])
    expect(resumen.saldo).toBe(50000000 + 2000000)
  })
})

describe("gastosPorCasa", () => {
  it("agrupa por casa, en orden Sauco y Duraznillo, con su total", () => {
    const items = [
      item({ nombre: "Camuzzi", casa: "duraznillo", montoEstimado: 300000 }),
      item({ nombre: "Servicoop", casa: "sauco", montoEstimado: 200000 }),
      item({ nombre: "Servicoop", casa: "duraznillo", montoReal: 150000 }),
      item({ nombre: "Netflix" }), // sin casa: no aparece
    ]
    const resultado = gastosPorCasa(items, DOLAR)
    expect(resultado.map(({ casa, total, items: deLaCasa }) => [casa, total, deLaCasa.length])).toEqual([
      ["sauco", 200000, 1],
      ["duraznillo", 450000, 2], // Camuzzi $ 3.000 + Servicoop real $ 1.500
    ])
  })

  it("en cada casa, primero Servicoop, después Camuzzi y al final los demás", () => {
    const items = [
      item({ nombre: "Agua", casa: "duraznillo" }),
      item({ nombre: "camuzzi duraznillo", casa: "duraznillo" }),
      item({ nombre: "servicoop duraznillo", casa: "duraznillo" }),
    ]
    const [, duraznillo] = gastosPorCasa(items, DOLAR)
    expect(duraznillo.items.map(({ item: { nombre } }) => nombre)).toEqual([
      "servicoop duraznillo",
      "camuzzi duraznillo",
      "Agua",
    ])
  })

  it("ordenarFilasPorServicio: lo mismo con filas { item, monto }, sin cambiar la lista original", () => {
    const filas = ["Netflix", "camuzzi sauco", "prime", "servicoop sauco"].map((nombre) => ({ item: { nombre }, monto: 1 }))
    expect(ordenarFilasPorServicio(filas).map(({ item }) => item.nombre)).toEqual([
      "servicoop sauco",
      "camuzzi sauco",
      "Netflix",
      "prime",
    ])
    expect(filas[0].item.nombre).toBe("Netflix")
  })

  it("una casa sin gastos aparece igual, con total 0", () => {
    expect(gastosPorCasa([], DOLAR).map(({ total }) => total)).toEqual([0, 0])
  })
})
