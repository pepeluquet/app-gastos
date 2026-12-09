import { describe, expect, it } from "vitest"
import {
  armarCuenta,
  cuentaDelMes,
  esMovimientoMostrable,
  mesDeInicio,
  prepararPago,
  quienPagoTexto,
  textoDelSaldo,
} from "./cuentaIna"

const inicial = { mes: "2026-05", tipo: "inicial", monto: -171358, nota: "Lo que traía la planilla" }
const pagoSeptiembre = { mes: "2026-09", tipo: "pago", monto: 8000000, nota: "" }

describe("esMovimientoMostrable", () => {
  it("acepta movimientos bien armados", () => {
    expect(esMovimientoMostrable(inicial)).toBe(true)
    expect(esMovimientoMostrable(pagoSeptiembre)).toBe(true)
  })

  it("rechaza los mal armados", () => {
    expect(esMovimientoMostrable(null)).toBe(false)
    expect(esMovimientoMostrable({ ...pagoSeptiembre, mes: "2026-13" })).toBe(false)
    expect(esMovimientoMostrable({ ...pagoSeptiembre, tipo: "otro" })).toBe(false)
    expect(esMovimientoMostrable({ ...pagoSeptiembre, monto: 0 })).toBe(false)
    expect(esMovimientoMostrable({ ...pagoSeptiembre, monto: 1.5 })).toBe(false)
    expect(esMovimientoMostrable({ ...pagoSeptiembre, nota: undefined })).toBe(false)
  })
})

describe("cuentaDelMes", () => {
  it("da el mes que se mira, con lo que viene de antes y el acumulado", () => {
    const esteMes = cuentaDelMes({
      movimientos: [inicial],
      mesesAnteriores: [{ mesId: "2026-05", saldo: -879854 }],
      mesId: "2026-06",
      saldoDelMes: 289935,
    })
    expect(esteMes).toMatchObject({ mesId: "2026-06", vieneDeAntes: -1051212, acumulado: -761277 })
  })

  it("sin movimientos, la cuenta arranca este mes con el saldo del mes", () => {
    const esteMes = cuentaDelMes({ movimientos: [], mesesAnteriores: [], mesId: "2026-06", saldoDelMes: 5000 })
    expect(esteMes).toMatchObject({ vieneDeAntes: 0, saldoDelMes: 5000, pagos: [], acumulado: 5000 })
  })

  it("antes de que arranque la cuenta no hay nada (null)", () => {
    expect(cuentaDelMes({ movimientos: [inicial], mesesAnteriores: [], mesId: "2026-04", saldoDelMes: 1 })).toBeNull()
  })
})

describe("mesDeInicio", () => {
  it("es el mes del saldo inicial", () => {
    expect(mesDeInicio([pagoSeptiembre, inicial])).toBe("2026-05")
  })

  it("sin saldo inicial, es el del primer movimiento", () => {
    expect(mesDeInicio([pagoSeptiembre, { ...pagoSeptiembre, mes: "2026-07" }])).toBe("2026-07")
  })

  it("sin movimientos, no hay inicio", () => {
    expect(mesDeInicio([])).toBe(null)
  })
})

describe("armarCuenta", () => {
  // Los saldos de cada mes de 2026 según la app (centavos)
  const meses = [
    { mesId: "2026-04", saldo: 999999 }, // antes del inicio: no cuenta
    { mesId: "2026-05", saldo: -879854 },
    { mesId: "2026-06", saldo: 289935 },
    { mesId: "2026-07", saldo: 111357 },
    { mesId: "2026-08", saldo: -7940767 },
    { mesId: "2026-09", saldo: -9647451 },
  ]

  it("arrastra el saldo mes a mes desde el inicial y suma los pagos", () => {
    const cuenta = armarCuenta({ meses, movimientos: [inicial, pagoSeptiembre] })
    expect(cuenta.map((m) => m.mesId)).toEqual(["2026-05", "2026-06", "2026-07", "2026-08", "2026-09"])
    expect(cuenta[0]).toMatchObject({ vieneDeAntes: -171358, saldoDelMes: -879854, totalPagos: 0, acumulado: -1051212 })
    expect(cuenta[1]).toMatchObject({ vieneDeAntes: -1051212, acumulado: -761277 })
    // Septiembre: −18.238.138 sin el pago; con los $ 80.000 que le pagué a Ina, −10.238.138
    expect(cuenta[4]).toMatchObject({ vieneDeAntes: -8590687, totalPagos: 8000000, acumulado: -10238138 })
    expect(cuenta[4].pagos).toEqual([pagoSeptiembre])
  })

  it("un pago que salda la cuenta la deja en cero", () => {
    const cuenta = armarCuenta({
      meses: [{ mesId: "2026-05", saldo: -50000 }],
      movimientos: [inicial, { mes: "2026-05", tipo: "pago", monto: 221358, nota: "" }],
    })
    expect(cuenta[0].acumulado).toBe(0)
  })

  it("sin movimientos no hay cuenta", () => {
    expect(armarCuenta({ meses, movimientos: [] })).toEqual([])
  })

  it("los ajustes suman como los pagos (el patio en noviembre)", () => {
    const patio = { mes: "2026-05", tipo: "ajuste", monto: 28500000, nota: "Mitad del patio" }
    const cuenta = armarCuenta({ meses: [{ mesId: "2026-05", saldo: 0 }], movimientos: [inicial, patio] })
    expect(cuenta[0]).toMatchObject({ pagos: [patio], totalPagos: 28500000, acumulado: 28328642 })
  })

  it("ignora los pagos de antes del inicio", () => {
    const viejo = { mes: "2026-04", tipo: "pago", monto: 500, nota: "" }
    const cuenta = armarCuenta({ meses, movimientos: [viejo, inicial] })
    expect(cuenta[0].vieneDeAntes).toBe(-171358)
  })
})

describe("textoDelSaldo", () => {
  it("dice quién le debe a quién", () => {
    expect(textoDelSaldo(100)).toBe("Ina te debe")
    expect(textoDelSaldo(-100)).toBe("Le debés a Ina")
    expect(textoDelSaldo(0)).toBe("Están a mano")
  })
})

describe("prepararPago", () => {
  it("si le pagué yo a Ina, el monto es positivo (baja lo que le debo)", () => {
    expect(prepararPago({ quien: "yo", monto: "80.000", nota: " efectivo " }, "2026-09")).toEqual({
      pago: { mes: "2026-09", tipo: "pago", monto: 8000000, nota: "efectivo" },
      errores: {},
    })
  })

  it("si me pagó Ina, el monto es negativo", () => {
    expect(prepararPago({ quien: "ina", monto: "285.000", nota: "" }, "2026-11").pago.monto).toBe(-28500000)
  })

  it("avisa los errores", () => {
    const { pago, errores } = prepararPago({ quien: "otro", monto: "0", nota: "x".repeat(81) }, "2026-13")
    expect(pago).toBe(null)
    expect(Object.keys(errores).sort()).toEqual(["mes", "monto", "nota", "quien"])
    expect(prepararPago({ quien: "yo", monto: "abc", nota: "" }, "2026-09").errores.monto).toBeDefined()
  })
})

describe("quienPagoTexto", () => {
  it("lee el signo del pago", () => {
    expect(quienPagoTexto(pagoSeptiembre)).toBe("Le pagaste a Ina")
    expect(quienPagoTexto({ monto: -1 })).toBe("Ina te pagó")
    expect(quienPagoTexto({ tipo: "ajuste", monto: 5, nota: "Mitad del patio" })).toBe("Mitad del patio")
  })
})
