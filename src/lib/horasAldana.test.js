import { describe, expect, it } from "vitest"
import { cambiosAlUsarHoras, formularioHorasInicial, horasATexto, montoPorHoras, prepararHorasAldana } from "./horasAldana"

describe("prepararHorasAldana", () => {
  it("24 horas × $ 13.500 = $ 324.000 (el pago de noviembre)", () => {
    expect(prepararHorasAldana({ valorHora: "13.500", horas: "24" })).toEqual({
      calculo: { horas: 24, valorHora: 1350000, monto: 32400000 },
      errores: {},
    })
  })

  it("acepta medias horas y cuartos: 24,5 h y 24,25 h", () => {
    expect(prepararHorasAldana({ valorHora: "13.500", horas: "24,5" }).calculo.monto).toBe(33075000)
    expect(prepararHorasAldana({ valorHora: "13.500", horas: "24,25" }).calculo).toEqual({
      horas: 24.25,
      valorHora: 1350000,
      monto: 32737500,
    })
  })

  it("valor hora con centavos: redondea al centavo", () => {
    // 10,33 h × $ 1.000,01 = $ 10.330,1033 → $ 10.330,10
    expect(prepararHorasAldana({ valorHora: "1.000,01", horas: "10,33" }).calculo.monto).toBe(1033010)
  })

  it("errores: vacíos, cero, letras y más horas de las que tiene un mes", () => {
    expect(prepararHorasAldana({ valorHora: "", horas: "" }).errores).toEqual({
      valorHora: "Escribí el valor de la hora, por ejemplo 13.500.",
      horas: "Escribí las horas, por ejemplo 24 o 24,5.",
    })
    expect(prepararHorasAldana({ valorHora: "0", horas: "0" }).errores).toEqual({
      valorHora: "El valor de la hora tiene que ser mayor a cero.",
      horas: "Las horas tienen que ser más que cero.",
    })
    expect(prepararHorasAldana({ valorHora: "13.500", horas: "veinte" }).calculo).toBeNull()
    expect(prepararHorasAldana({ valorHora: "13.500", horas: "745" }).errores.horas).toBe(
      "Un mes tiene como mucho 744 horas."
    )
    expect(prepararHorasAldana({ valorHora: "13.500", horas: "744" }).calculo.horas).toBe(744)
  })
})

describe("montoPorHoras", () => {
  it("cuenta en centésimos de hora, sin errores de decimales", () => {
    expect(montoPorHoras(2400, 1350000)).toBe(32400000)
    expect(montoPorHoras(10, 1)).toBe(0) // 0,1 h × 1 centavo = 0,1 centavo → 0
  })
})

describe("formularioHorasInicial", () => {
  it("sin cálculo previo: el valor hora de la configuración y horas vacías", () => {
    expect(formularioHorasInicial({}, 1350000)).toEqual({ valorHora: "13.500", horas: "" })
  })

  it("con cálculo previo: lo que usó ese pago, aunque la configuración haya cambiado", () => {
    expect(formularioHorasInicial({ horas: 24.5, valorHora: 1350000 }, 1500000)).toEqual({
      valorHora: "13.500",
      horas: "24,5",
    })
  })

  it("sin nada guardado: todo vacío", () => {
    expect(formularioHorasInicial({}, undefined)).toEqual({ valorHora: "", horas: "" })
  })
})

describe("horasATexto y cambiosAlUsarHoras", () => {
  it("24 → '24' y 24.5 → '24,5'", () => {
    expect(horasATexto(24)).toBe("24")
    expect(horasATexto(24.5)).toBe("24,5")
  })

  it("guarda el monto como real, con las horas y el valor hora usados", () => {
    expect(cambiosAlUsarHoras({ horas: 24, valorHora: 1350000, monto: 32400000 })).toEqual({
      montoReal: 32400000,
      horas: 24,
      valorHora: 1350000,
    })
  })
})
