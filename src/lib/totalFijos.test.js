import { describe, expect, it } from "vitest"
import { calcularTotalFijos, esGastoFijoMostrable, ordenarGastosFijos } from "./gastoFijo"

// Solo los campos que usan estas funciones
function gasto(nombre, moneda, montoEstimado, diaVencimiento = 10, activo = true) {
  return { nombre, moneda, montoEstimado, diaVencimiento, activo }
}

describe("ordenarGastosFijos", () => {
  it("ordena por día de vencimiento y, si coincide, por nombre", () => {
    const ordenados = ordenarGastosFijos([
      gasto("Netflix", "USD", 1326, 15),
      gasto("Luz", "ARS", 100, 5),
      gasto("Agua", "ARS", 100, 15),
    ])
    expect(ordenados.map((g) => g.nombre)).toEqual(["Luz", "Agua", "Netflix"])
  })

  it("deja los desactivados al final", () => {
    const ordenados = ordenarGastosFijos([
      gasto("Viejo", "ARS", 100, 1, false),
      gasto("Internet", "ARS", 100, 20),
    ])
    expect(ordenados.map((g) => g.nombre)).toEqual(["Internet", "Viejo"])
  })

  it("no modifica la lista original", () => {
    const original = [gasto("B", "ARS", 1, 2), gasto("A", "ARS", 1, 1)]
    ordenarGastosFijos(original)
    expect(original[0].nombre).toBe("B")
  })
})

describe("calcularTotalFijos", () => {
  const gastos = [
    gasto("Internet", "ARS", 3880000), // $ 38.800
    gasto("Netflix", "USD", 1326), // US$ 13,26
    gasto("Spotify", "USD", 674), // US$ 6,74
  ]

  it("suma pesos y dólares convertidos con el dólar de tarjeta", () => {
    // US$ 20,00 × $ 1.525 = $ 30.500 → total $ 69.300
    expect(calcularTotalFijos(gastos, 152500)).toEqual({
      totalPesos: 6930000,
      soloPesos: 3880000,
      totalDolares: 2000,
      faltaCotizacion: false,
    })
  })

  it("no suma los desactivados", () => {
    const conUnoDesactivado = [...gastos, gasto("Viejo", "ARS", 999999, 1, false)]
    expect(calcularTotalFijos(conUnoDesactivado, 152500).totalPesos).toBe(6930000)
  })

  it("si hay dólares y falta la cotización, no inventa un total", () => {
    expect(calcularTotalFijos(gastos, null)).toEqual({
      totalPesos: null,
      soloPesos: 3880000,
      totalDolares: 2000,
      faltaCotizacion: true,
    })
  })

  it("sin gastos en dólares no necesita la cotización", () => {
    const resultado = calcularTotalFijos([gasto("Internet", "ARS", 3880000)], null)
    expect(resultado.totalPesos).toBe(3880000)
    expect(resultado.faltaCotizacion).toBe(false)
  })

  it("con la lista vacía da cero", () => {
    expect(calcularTotalFijos([], 152500).totalPesos).toBe(0)
  })
})

describe("esGastoFijoMostrable", () => {
  it("acepta un gasto bien formado", () => {
    expect(esGastoFijoMostrable(gasto("Internet", "ARS", 3880000))).toBe(true)
  })

  it("rechaza montos que no son centavos enteros", () => {
    expect(esGastoFijoMostrable(gasto("Raro", "ARS", 100.5))).toBe(false)
    expect(esGastoFijoMostrable(gasto("Raro", "ARS", "100"))).toBe(false)
  })

  it("rechaza monedas desconocidas, días inválidos o sin nombre", () => {
    expect(esGastoFijoMostrable(gasto("Raro", "EUR", 100))).toBe(false)
    expect(esGastoFijoMostrable(gasto("Raro", "ARS", 100, 0))).toBe(false)
    expect(esGastoFijoMostrable(gasto("", "ARS", 100))).toBe(false)
  })
})
