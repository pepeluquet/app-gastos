import { describe, expect, it } from "vitest"
import {
  diaDeLaFecha,
  esFechaValida,
  esInversionMostrable,
  formatearFecha,
  formatearFechaCorta,
  marcasDelRango,
  hoy,
  inversionAFormulario,
  porcentajeDeGanancia,
  prepararInversion,
  puntosDelGrafico,
  resumenDelFondo,
  resumenInversiones,
} from "./inversiones"

describe("fechas", () => {
  it("solo acepta fechas que existen", () => {
    expect(esFechaValida("2026-12-06")).toBe(true)
    expect(esFechaValida("2028-02-29")).toBe(true) // año bisiesto
    expect(esFechaValida("2026-02-30")).toBe(false)
    expect(esFechaValida("2026-13-01")).toBe(false)
    expect(esFechaValida("06/12/2026")).toBe(false)
    expect(esFechaValida(undefined)).toBe(false)
  })

  it("hoy en formato AAAA-MM-DD", () => {
    expect(hoy(new Date(2026, 11, 6))).toBe("2026-12-06")
  })

  it("se muestra como DD/MM/AAAA", () => {
    expect(formatearFecha("2026-12-06")).toBe("06/12/2026")
  })
})

describe("prepararInversion", () => {
  const formulario = { fondo: "FIMA", fecha: "2026-12-06", aporte: "100.000", saldo: "1.250.000,50" }

  it("pasa los textos a centavos", () => {
    expect(prepararInversion(formulario)).toEqual({
      inversion: { fondo: "FIMA", fecha: "2026-12-06", aporte: 10000000, saldo: 125000050 },
      errores: {},
    })
  })

  it("sin aporte cuenta como 0 (solo se anota cuánto vale)", () => {
    expect(prepararInversion({ ...formulario, aporte: " " }).inversion.aporte).toBe(0)
  })

  it("con datos mal cargados devuelve los errores", () => {
    const { inversion, errores } = prepararInversion({ fondo: "Otro", fecha: "", aporte: "abc", saldo: "" })
    expect(inversion).toBeNull()
    expect(Object.keys(errores)).toEqual(["fondo", "fecha", "aporte", "saldo"])
  })

  it("ida y vuelta con el formulario", () => {
    const { inversion } = prepararInversion(formulario)
    expect(inversionAFormulario(inversion)).toEqual({ ...formulario, saldo: "1.250.000,50" })
    expect(inversionAFormulario({ ...inversion, aporte: 0 }).aporte).toBe("")
  })
})

describe("esInversionMostrable", () => {
  it("descarta las cargas mal armadas", () => {
    const buena = { fondo: "Cocos", fecha: "2026-12-06", aporte: 0, saldo: 100 }
    expect(esInversionMostrable(buena)).toBe(true)
    expect(esInversionMostrable({ ...buena, fondo: "Otro" })).toBe(false)
    expect(esInversionMostrable({ ...buena, aporte: 1.5 })).toBe(false)
    expect(esInversionMostrable({ ...buena, saldo: -1 })).toBe(false)
    expect(esInversionMostrable(null)).toBe(false)
  })
})

describe("porcentajeDeGanancia", () => {
  it("con un decimal; null si no hay aportes", () => {
    expect(porcentajeDeGanancia(2500000, 10000000)).toBe(25)
    expect(porcentajeDeGanancia(1234, 100000)).toBe(1.2)
    expect(porcentajeDeGanancia(-500, 10000)).toBe(-5)
    expect(porcentajeDeGanancia(100, 0)).toBeNull()
  })
})

describe("resumenDelFondo", () => {
  // Puse $ 100.000 en octubre, $ 50.000 en noviembre y en diciembre solo miré el saldo
  const cargas = [
    { id: "c", fondo: "FIMA", fecha: "2026-12-01", aporte: 0, saldo: 15800000 },
    { id: "a", fondo: "FIMA", fecha: "2026-10-01", aporte: 10000000, saldo: 10000000 },
    { id: "b", fondo: "FIMA", fecha: "2026-11-01", aporte: 5000000, saldo: 15300000 },
  ]

  it("suma los aportes y calcula la ganancia con el último saldo", () => {
    const resumen = resumenDelFondo(cargas)
    expect(resumen).toMatchObject({ saldo: 15800000, aportado: 15000000, ganancia: 800000, porcentaje: 5.3 })
  })

  it("cada carga con lo aportado hasta ese día y lo que rindió desde la anterior (de la más nueva a la más vieja)", () => {
    const { cargas: conCuentas } = resumenDelFondo(cargas)
    expect(conCuentas.map(({ id, aportado, ganancia, rendimiento }) => ({ id, aportado, ganancia, rendimiento }))).toEqual([
      { id: "c", aportado: 15000000, ganancia: 800000, rendimiento: 500000 },
      // noviembre: 153.000 − 100.000 de antes − 50.000 nuevos = rindió 3.000
      { id: "b", aportado: 15000000, ganancia: 300000, rendimiento: 300000 },
      { id: "a", aportado: 10000000, ganancia: 0, rendimiento: null },
    ])
  })

  it("sin cargas, todo en 0", () => {
    expect(resumenDelFondo([])).toEqual({ cargas: [], saldo: 0, aportado: 0, ganancia: 0, porcentaje: null })
  })
})

describe("resumenInversiones", () => {
  it("un resumen por fondo, en orden, y el total de los dos", () => {
    const resumen = resumenInversiones([
      { fondo: "Cocos", fecha: "2026-12-01", aporte: 2000000, saldo: 2100000 },
      { fondo: "FIMA", fecha: "2026-12-01", aporte: 10000000, saldo: 10400000 },
    ])
    expect(resumen.fondos.map((fondo) => [fondo.fondo, fondo.ganancia])).toEqual([
      ["FIMA", 400000],
      ["Cocos", 100000],
    ])
    expect(resumen.total).toEqual({ saldo: 12500000, aportado: 12000000, ganancia: 500000, porcentaje: 4.2 })
  })
})

describe("gráfico de evolución", () => {
  it("los días entre fechas son los reales", () => {
    expect(diaDeLaFecha("2026-11-01") - diaDeLaFecha("2026-10-01")).toBe(31)
    expect(diaDeLaFecha("2027-01-01") - diaDeLaFecha("2026-12-31")).toBe(1)
  })

  it("los puntos van de la carga más vieja a la más nueva", () => {
    const { cargas } = resumenDelFondo([
      { id: "b", fondo: "FIMA", fecha: "2026-11-01", aporte: 5000000, saldo: 15300000 },
      { id: "a", fondo: "FIMA", fecha: "2026-10-01", aporte: 10000000, saldo: 10000000 },
    ])
    expect(puntosDelGrafico(cargas)).toEqual([
      { id: "a", fecha: "2026-10-01", dia: diaDeLaFecha("2026-10-01"), saldo: 10000000, aportado: 10000000, ganancia: 0 },
      { id: "b", fecha: "2026-11-01", dia: diaDeLaFecha("2026-11-01"), saldo: 15300000, aportado: 15000000, ganancia: 300000 },
    ])
  })

  it("el eje cubre del menor al mayor con números redondos, sin arrancar en 0", () => {
    // de $ 100.000 a $ 153.000 → marcas cada $ 20.000, de 100.000 a 160.000
    expect(marcasDelRango(10000000, 15300000)).toEqual([10000000, 12000000, 14000000, 16000000])
  })

  it("si todo vale lo mismo, igual arma un rango alrededor", () => {
    const marcas = marcasDelRango(10000000, 10000000)
    expect(marcas[0]).toBeLessThan(10000000)
    expect(marcas.at(-1)).toBeGreaterThan(10000000)
  })

  it("fecha corta para el eje", () => {
    expect(formatearFechaCorta("2026-10-01")).toBe("01/10/26")
  })
})
