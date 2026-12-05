import { describe, expect, it } from "vitest"
import { esMesValido, mesActual, mesAnterior, mesSiguiente, nombreMes } from "./fechas"

describe("mesActual", () => {
  // Pasamos una fecha fija: si usáramos "hoy", el test fallaría solo al cambiar de mes
  it("devuelve el mes de la fecha en formato YYYY-MM", () => {
    expect(mesActual(new Date(2026, 11, 3))).toBe("2026-12")
  })

  it("agrega el cero en los meses de un dígito", () => {
    expect(mesActual(new Date(2027, 0, 15))).toBe("2027-01")
  })
})

describe("nombreMes", () => {
  it("devuelve el nombre del mes en español y el año", () => {
    expect(nombreMes("2026-12")).toBe("Diciembre 2026")
    expect(nombreMes("2027-01")).toBe("Enero 2027")
  })

  it("rechaza textos que no tienen el formato YYYY-MM", () => {
    expect(() => nombreMes("2026-13")).toThrow()
    expect(() => nombreMes("12-2026")).toThrow()
    expect(() => nombreMes("")).toThrow()
  })
})

describe("mesAnterior y mesSiguiente", () => {
  it("restan y suman un mes", () => {
    expect(mesAnterior("2026-12")).toBe("2026-11")
    expect(mesSiguiente("2026-11")).toBe("2026-12")
  })

  it("cruzan el año", () => {
    expect(mesAnterior("2027-01")).toBe("2026-12")
    expect(mesSiguiente("2026-12")).toBe("2027-01")
  })

  it("rechazan meses mal escritos", () => {
    expect(() => mesAnterior("2026-13")).toThrow()
  })
})

describe("esMesValido", () => {
  it("acepta meses YYYY-MM", () => {
    expect(esMesValido("2026-12")).toBe(true)
    expect(esMesValido("2027-01")).toBe(true)
  })

  it("rechaza todo lo demás", () => {
    for (const valor of ["2026-13", "2026-00", "2026-1", "26-12", "diciembre", "", undefined]) {
      expect(esMesValido(valor)).toBe(false)
    }
  })
})
