import { describe, expect, it } from "vitest"
import { prepararDolarTarjeta } from "./config"

describe("prepararDolarTarjeta con datos válidos", () => {
  it("convierte $ 1.525 a centavos", () => {
    expect(prepararDolarTarjeta("1.525")).toEqual({ centavos: 152500, error: null })
  })

  it("acepta decimales con coma", () => {
    expect(prepararDolarTarjeta("1.525,50").centavos).toBe(152550)
  })

  it("acepta el número sin punto de miles", () => {
    expect(prepararDolarTarjeta("1525").centavos).toBe(152500)
  })

  it("ignora espacios al principio y al final", () => {
    expect(prepararDolarTarjeta("  1.525  ").centavos).toBe(152500)
  })
})

describe("prepararDolarTarjeta con datos inválidos", () => {
  function errorDe(texto) {
    const { centavos, error } = prepararDolarTarjeta(texto)
    expect(centavos).toBeNull()
    return error
  }

  it("pide un valor si está vacío", () => {
    expect(errorDe("   ")).toMatch(/Escribí/)
  })

  it("rechaza el punto como decimal (1525.50 es ambiguo)", () => {
    expect(errorDe("1525.50")).toBeTruthy()
  })

  it("rechaza letras", () => {
    expect(errorDe("mil")).toBeTruthy()
  })

  it("rechaza cero", () => {
    expect(errorDe("0")).toMatch(/mayor a cero/)
  })

  it("rechaza negativos", () => {
    expect(errorDe("-1.525")).toBeTruthy()
  })

  it("no se rompe si no llega texto", () => {
    expect(errorDe(undefined)).toBeTruthy()
  })
})
