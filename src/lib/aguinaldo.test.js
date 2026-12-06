import { describe, expect, it } from "vitest"
import {
  esAguinaldoDeAldana,
  esMesDeAguinaldo,
  esPagoDeAldana,
  itemDelAguinaldo,
  mesesDelSemestre,
  pagadoAAldana,
  sugerirAguinaldo,
  yaTieneAguinaldo,
} from "./aguinaldo"

// Un pago a Aldana con su monto real (en centavos)
const aldana = (montoReal, extra = {}) => ({ nombre: "aldana", moneda: "ARS", montoEstimado: montoReal, montoReal, ...extra })
const otro = { nombre: "gym", moneda: "ARS", montoEstimado: 5700000, montoReal: 5700000 }

describe("esMesDeAguinaldo", () => {
  it("solo junio y diciembre", () => {
    expect(esMesDeAguinaldo("2026-06")).toBe(true)
    expect(esMesDeAguinaldo("2026-12")).toBe(true)
    expect(esMesDeAguinaldo("2026-11")).toBe(false)
    expect(esMesDeAguinaldo("2027-01")).toBe(false)
  })
})

describe("mesesDelSemestre", () => {
  it("diciembre: de julio a diciembre", () => {
    expect(mesesDelSemestre("2026-12")).toEqual(["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"])
  })

  it("junio: de enero a junio", () => {
    expect(mesesDelSemestre("2027-06")).toEqual(["2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06"])
  })
})

describe("qué gastos son de Aldana", () => {
  it("por el nombre, sin importar mayúsculas ni espacios", () => {
    expect(esPagoDeAldana({ nombre: "Aldana" })).toBe(true)
    expect(esPagoDeAldana({ nombre: " ALDANA " })).toBe(true)
    expect(esPagoDeAldana({ nombre: "gym" })).toBe(false)
  })

  it("el aguinaldo no cuenta como un pago del mes (si no, inflaría el mejor mes)", () => {
    expect(esAguinaldoDeAldana({ nombre: "Aguinaldo Aldana" })).toBe(true)
    expect(esPagoDeAldana({ nombre: "Aguinaldo Aldana" })).toBe(false)
  })
})

describe("pagadoAAldana", () => {
  it("suma los pagos reales del mes y deja afuera lo demás", () => {
    expect(pagadoAAldana([aldana(31200000), aldana(2600000), otro])).toBe(33800000)
  })

  it("lo estimado (sin monto real) no cuenta", () => {
    expect(pagadoAAldana([aldana(null, { montoEstimado: 31200000 })])).toBe(0)
  })
})

describe("sugerirAguinaldo", () => {
  // 24 horas × $ 13.000 = $ 312.000; en octubre 25 horas × $ 13.000 = $ 325.000
  const meses = [
    { mesId: "2026-06", items: [aldana(99900000)] }, // otro semestre: no cuenta
    { mesId: "2026-07", items: [aldana(31200000), otro] },
    { mesId: "2026-08", items: [aldana(31200000)] },
    { mesId: "2026-09", items: [] },
    { mesId: "2026-10", items: [aldana(32500000)] },
    { mesId: "2026-11", items: [aldana(32500000)] },
    { mesId: "2026-12", items: [aldana(null, { montoEstimado: 40000000 })] }, // estimado: no cuenta
  ]

  it("en diciembre: la mitad del mejor mes de julio a diciembre", () => {
    expect(sugerirAguinaldo("2026-12", meses)).toEqual({ monto: 16250000, mejorMes: "2026-10", mejorMonto: 32500000 })
  })

  it("en otro mes no sugiere nada", () => {
    expect(sugerirAguinaldo("2026-11", meses)).toBeNull()
  })

  it("sin pagos a Aldana en el semestre no sugiere nada", () => {
    expect(sugerirAguinaldo("2027-06", meses)).toBeNull()
  })

  it("redondea al centavo", () => {
    expect(sugerirAguinaldo("2026-12", [{ mesId: "2026-08", items: [aldana(1000001)] }]).monto).toBe(500001)
  })
})

describe("yaTieneAguinaldo", () => {
  it("avisa si el mes ya tiene el aguinaldo cargado", () => {
    expect(yaTieneAguinaldo([aldana(32500000), { nombre: "Aguinaldo Aldana" }])).toBe(true)
    expect(yaTieneAguinaldo([aldana(32500000), otro])).toBe(false)
  })
})

describe("itemDelAguinaldo", () => {
  it("copia del pago a Aldana el medio de pago, el día y el reparto", () => {
    const modelo = aldana(32500000, {
      categoria: "Casa",
      vence: 12,
      medioPago: "cuenta-bbva",
      reparto: { persona: "ina", porcentaje: 50 },
    })
    expect(itemDelAguinaldo(16250000, modelo)).toEqual({
      origen: "manual",
      nombre: "Aguinaldo Aldana",
      categoria: "Casa",
      moneda: "ARS",
      montoEstimado: 16250000,
      montoReal: 16250000,
      vence: 12,
      medioPago: "cuenta-bbva",
      pagado: false,
      pagaQuien: "yo",
      reparto: { persona: "ina", porcentaje: 50 },
    })
  })

  it("sin pago a Aldana en el mes usa lo de siempre (50 % con Ina)", () => {
    expect(itemDelAguinaldo(16250000)).toMatchObject({ vence: 10, medioPago: "cuenta-mp", reparto: { persona: "ina", porcentaje: 50 } })
  })
})
