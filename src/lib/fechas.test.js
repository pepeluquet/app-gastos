import { describe, expect, it } from "vitest"
import { mesActual, nombreMes } from "./fechas"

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
