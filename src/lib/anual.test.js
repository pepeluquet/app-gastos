import { describe, expect, it } from "vitest"
import { formatearCompacto, marcasDelEje, mayorTotalMensual, mesesDelAnio, resumenAnual, totalesDelMes } from "./anual"

const DOLAR = 152500 // $ 1.525

function item(cambios = {}) {
  return {
    nombre: "Luz",
    categoria: "Servicios",
    moneda: "ARS",
    montoEstimado: 1000000, // $ 10.000
    montoReal: null,
    medioPago: "cuenta-bbva",
    pagado: false,
    ...cambios,
  }
}

describe("mesesDelAnio", () => {
  it("da los 12 meses con dos dígitos", () => {
    const meses = mesesDelAnio(2027)
    expect(meses).toHaveLength(12)
    expect(meses[0]).toBe("2027-01")
    expect(meses[11]).toBe("2027-12")
  })
})

describe("totalesDelMes", () => {
  it("suma por categoría, con el monto real si está", () => {
    const items = [
      item(),
      item({ montoReal: 1200000 }),
      item({ categoria: "Auto", montoEstimado: 5000000 }),
    ]
    expect(totalesDelMes(items, DOLAR)).toEqual({
      porCategoria: { Servicios: 2200000, Auto: 5000000 },
      total: 7200000,
      sinConvertir: 0,
    })
  })

  it("lo que pagan Ina o Mauri no cuenta; lo que pagué yo cuenta completo aunque se reparta", () => {
    const items = [
      item({ pagaQuien: "ina", reparto: { persona: "ina", porcentaje: 50 } }),
      item({ pagaQuien: "yo", reparto: { persona: "mauri", porcentaje: 100 } }),
    ]
    expect(totalesDelMes(items, DOLAR).total).toBe(1000000)
  })

  it("los dólares se pasan con el dólar del mes", () => {
    const netflix = item({ categoria: "Suscripciones", moneda: "USD", montoEstimado: 1326 })
    expect(totalesDelMes([netflix], DOLAR).porCategoria).toEqual({ Suscripciones: 2022150 })
  })

  it("sin dólar del mes, los dólares van aparte", () => {
    const netflix = item({ categoria: "Suscripciones", moneda: "USD", montoEstimado: 1326 })
    expect(totalesDelMes([item(), netflix], null)).toEqual({
      porCategoria: { Servicios: 1000000 },
      total: 1000000,
      sinConvertir: 1326,
    })
  })
})

describe("resumenAnual", () => {
  // Enero y marzo armados; febrero no (mes null)
  const meses = [
    { mesId: "2027-01", mes: { dolarTarjeta: DOLAR }, items: [item(), item({ categoria: "Auto", montoEstimado: 3000000 })] },
    { mesId: "2027-02", mes: null, items: [] },
    {
      mesId: "2027-03",
      mes: { dolarTarjeta: 200000 }, // otro dólar: cada mes usa el suyo
      items: [item({ categoria: "Suscripciones", moneda: "USD", montoEstimado: 1000 })],
    },
  ]
  const resumen = resumenAnual(meses)

  it("un renglón por mes, marcando los que no existen", () => {
    expect(resumen.meses.map(({ mesId, existe, total }) => [mesId, existe, total])).toEqual([
      ["2027-01", true, 4000000],
      ["2027-02", false, 0],
      ["2027-03", true, 2000000], // US$ 10 × $ 2.000
    ])
  })

  it("total por categoría y del año", () => {
    expect(resumen.porCategoria).toEqual({ Servicios: 1000000, Auto: 3000000, Suscripciones: 2000000 })
    expect(resumen.total).toBe(6000000)
  })

  it("las categorías van en el orden de la lista, solo las que tuvieron gastos", () => {
    expect(resumen.categorias).toEqual(["Servicios", "Suscripciones", "Auto"])
  })

  it("una categoría desconocida va al final", () => {
    const raro = resumenAnual([{ mesId: "2027-01", mes: { dolarTarjeta: DOLAR }, items: [item({ categoria: "Viajes" }), item()] }])
    expect(raro.categorias).toEqual(["Servicios", "Viajes"])
  })

  it("mayorTotalMensual da el mes más caro (0 si no hay nada)", () => {
    expect(mayorTotalMensual(resumen)).toBe(4000000)
    expect(mayorTotalMensual(resumenAnual([{ mesId: "2027-01", mes: null, items: [] }]))).toBe(0)
  })
})

describe("formatearCompacto", () => {
  it("millones con una coma decimal, miles redondos", () => {
    expect(formatearCompacto(150000000)).toBe("$ 1,5 M")
    expect(formatearCompacto(100000000)).toBe("$ 1 M")
    expect(formatearCompacto(85000000)).toBe("$ 850 mil")
    expect(formatearCompacto(50000)).toBe("$ 500")
    expect(formatearCompacto(0)).toBe("$ 0")
  })
})

describe("marcasDelEje", () => {
  it("números redondos desde 0 hasta pasar el mayor", () => {
    expect(marcasDelEje(130000000)).toEqual([0, 50000000, 100000000, 150000000]) // $ 1,3 M → 0, 500 mil, 1 M, 1,5 M
    expect(marcasDelEje(40000000)).toEqual([0, 10000000, 20000000, 30000000, 40000000]) // justo $ 400 mil
  })

  it("sin gastos, solo el 0", () => {
    expect(marcasDelEje(0)).toEqual([0])
  })

  it("la última marca siempre alcanza al mayor", () => {
    for (const mayor of [1, 99, 12345678, 987654321]) {
      const marcas = marcasDelEje(mayor)
      expect(marcas.at(-1)).toBeGreaterThanOrEqual(mayor)
    }
  })
})

describe("colorDeCategoria", () => {
  it("cada categoría tiene su color, distinto de las demás", async () => {
    const { colorDeCategoria } = await import("./coloresCategorias")
    const { CATEGORIAS } = await import("./gastoFijo")
    const colores = CATEGORIAS.map(colorDeCategoria)
    expect(new Set(colores).size).toBe(CATEGORIAS.length)
    expect(colores.every((color) => /^#[0-9a-f]{6}$/.test(color))).toBe(true)
  })
})
