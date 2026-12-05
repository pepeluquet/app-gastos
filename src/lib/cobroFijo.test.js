import { describe, expect, it } from "vitest"
import { cobroAFormulario, cobrosDelMes, esCobroMostrable, prepararCobroFijo } from "./cobroFijo"

describe("prepararCobroFijo", () => {
  it("el alquiler de Mauri", () => {
    expect(prepararCobroFijo({ nombre: " Alquiler Sauco ", persona: "mauri", monto: "500.000" })).toEqual({
      cobro: { nombre: "Alquiler Sauco", persona: "mauri", monto: 50000000 },
      errores: {},
    })
  })

  it("marca cada campo con error", () => {
    const { cobro, errores } = prepararCobroFijo({ nombre: "", persona: "yo", monto: "0" })
    expect(cobro).toBeNull()
    expect(Object.keys(errores).sort()).toEqual(["monto", "nombre", "persona"])
  })

  it("ida y vuelta", () => {
    const { cobro } = prepararCobroFijo({ nombre: "Alquiler Sauco", persona: "mauri", monto: "500.000" })
    expect(prepararCobroFijo(cobroAFormulario(cobro)).cobro).toEqual(cobro)
  })
})

describe("cobrosDelMes", () => {
  it("devuelve solo los cobros bien armados", () => {
    const bueno = { nombre: "Alquiler Sauco", persona: "mauri", monto: 50000000 }
    const mes = { cobros: [bueno, { nombre: "Raro", persona: "yo", monto: 1 }, null, { nombre: "X", persona: "ina", monto: 10.5 }] }
    expect(cobrosDelMes(mes)).toEqual([bueno])
  })

  it("un mes sin cobros (de antes de la Etapa 6) da lista vacía", () => {
    expect(cobrosDelMes({ dolarTarjeta: 1 })).toEqual([])
    expect(cobrosDelMes(null)).toEqual([])
  })

  it("esCobroMostrable rechaza montos rotos", () => {
    expect(esCobroMostrable({ nombre: "A", persona: "ina", monto: -5 })).toBe(false)
  })
})
