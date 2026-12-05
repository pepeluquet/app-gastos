import { describe, expect, it } from "vitest"
import { calcularTotalesMes, estadoDelItem, montoDelItem, montoEnPesos } from "./mes"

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

  it("si hay dólares y el mes no tiene cotización, avisa y no los suma", () => {
    const totales = calcularTotalesMes(items, null)
    expect(totales.faltaCotizacion).toBe(true)
    expect(totales.total).toBe(11000000) // solo los pesos
  })

  it("con el mes vacío todo da cero", () => {
    expect(calcularTotalesMes([], DOLAR)).toEqual({
      total: 0,
      pagado: 0,
      faltaPagar: 0,
      porTarjeta: {},
      faltaCotizacion: false,
    })
  })
})
