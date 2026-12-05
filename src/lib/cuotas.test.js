import { describe, expect, it } from "vitest"
import {
  cuotaDelMes,
  cuotasDelMes,
  primeraCuotaDesde,
  proyeccionCuotas,
  totalDeLaProyeccion,
  ultimoMesDeCuotas,
} from "./cuotas"

// Una compra en cuotas con lo mínimo que usan los cálculos
function compra(cambios = {}) {
  return {
    id: "heladera",
    descripcion: "Heladera",
    tarjeta: "tarjeta-bbva",
    moneda: "ARS",
    montoCuota: 5000000, // $ 50.000
    cuotas: 12,
    primeraCuota: "2026-04",
    activo: true,
    ...cambios,
  }
}

describe("cuotaDelMes", () => {
  it("la primera cuota cae en el mes de primeraCuota", () => {
    expect(cuotaDelMes(compra(), "2026-04")).toBe(1)
  })

  it("cuenta las cuotas mes a mes, cruzando de año", () => {
    expect(cuotaDelMes(compra(), "2026-12")).toBe(9)
    expect(cuotaDelMes(compra(), "2027-03")).toBe(12)
  })

  it("antes de empezar o después de terminar no hay cuota (null)", () => {
    expect(cuotaDelMes(compra(), "2026-03")).toBeNull()
    expect(cuotaDelMes(compra(), "2027-04")).toBeNull()
  })

  it("en 1 cuota, solo cae en ese mes", () => {
    expect(cuotaDelMes(compra({ cuotas: 1 }), "2026-04")).toBe(1)
    expect(cuotaDelMes(compra({ cuotas: 1 }), "2026-05")).toBeNull()
  })
})

describe("primeraCuotaDesde", () => {
  it("si en diciembre pago la 9, la primera fue en abril", () => {
    expect(primeraCuotaDesde("2026-12", 9)).toBe("2026-04")
  })

  it("si en diciembre pago la 1, la primera es diciembre", () => {
    expect(primeraCuotaDesde("2026-12", 1)).toBe("2026-12")
  })

  it("vuelve a dar la misma cuota con cuotaDelMes", () => {
    const primeraCuota = primeraCuotaDesde("2027-02", 5)
    expect(cuotaDelMes(compra({ primeraCuota }), "2027-02")).toBe(5)
  })
})

describe("ultimoMesDeCuotas", () => {
  it("12 cuotas desde abril 2026 terminan en marzo 2027", () => {
    expect(ultimoMesDeCuotas(compra())).toBe("2027-03")
  })

  it("1 cuota termina el mismo mes", () => {
    expect(ultimoMesDeCuotas(compra({ cuotas: 1 }))).toBe("2026-04")
  })
})

describe("cuotasDelMes", () => {
  const compras = [
    compra(), // cuota 9 de 12 en dic 2026
    compra({ id: "tele", descripcion: "Tele", cuotas: 9 }), // cuota 9 de 9: termina en dic 2026
    compra({ id: "viejo", descripcion: "Viejo", cuotas: 3 }), // terminó en jun 2026
    compra({ id: "pausada", descripcion: "Pausada", activo: false }),
  ]

  it("trae las compras activas que tienen cuota ese mes, con su número", () => {
    const deDiciembre = cuotasDelMes(compras, "2026-12")
    expect(deDiciembre.map((c) => [c.compra.id, c.numero, c.esLaUltima])).toEqual([
      ["heladera", 9, false],
      ["tele", 9, true],
    ])
  })

  it("sin compras, no hay cuotas", () => {
    expect(cuotasDelMes([], "2026-12")).toEqual([])
  })
})

describe("proyeccionCuotas", () => {
  const compras = [
    compra(), // BBVA $ 50.000 hasta mar 2027
    compra({ id: "tele", cuotas: 9 }), // BBVA $ 50.000 hasta dic 2026
    compra({ id: "curso", tarjeta: "tarjeta-mp", moneda: "USD", montoCuota: 2000, cuotas: 3, primeraCuota: "2027-01" }),
  ]

  it("suma por mes y por tarjeta, pesos y dólares aparte", () => {
    expect(proyeccionCuotas(compras, "2026-12", 3)).toEqual([
      { mes: "2026-12", porTarjeta: { "tarjeta-bbva": { pesos: 10000000, dolares: 0 } } },
      {
        mes: "2027-01",
        porTarjeta: {
          "tarjeta-bbva": { pesos: 5000000, dolares: 0 },
          "tarjeta-mp": { pesos: 0, dolares: 2000 },
        },
      },
      {
        mes: "2027-02",
        porTarjeta: {
          "tarjeta-bbva": { pesos: 5000000, dolares: 0 },
          "tarjeta-mp": { pesos: 0, dolares: 2000 },
        },
      },
    ])
  })

  it("un mes sin cuotas queda vacío", () => {
    expect(proyeccionCuotas(compras, "2028-01", 1)).toEqual([{ mes: "2028-01", porTarjeta: {} }])
  })

  it("no cuenta las compras desactivadas", () => {
    expect(proyeccionCuotas([compra({ activo: false })], "2026-12", 1)).toEqual([{ mes: "2026-12", porTarjeta: {} }])
  })
})

describe("totalDeLaProyeccion", () => {
  const porTarjeta = {
    "tarjeta-bbva": { pesos: 5000000, dolares: 0 },
    "tarjeta-mp": { pesos: 1000000, dolares: 2000 }, // US$ 20
  }

  it("suma todas las tarjetas y pasa los dólares con el dólar de hoy", () => {
    // $ 60.000 + US$ 20 × $ 1.525 = $ 90.500
    expect(totalDeLaProyeccion(porTarjeta, 152500)).toEqual({ pesos: 9050000, dolares: 0 })
  })

  it("sin dólar de tarjeta, los dólares van aparte", () => {
    expect(totalDeLaProyeccion(porTarjeta, null)).toEqual({ pesos: 6000000, dolares: 2000 })
  })

  it("un mes sin cuotas da cero", () => {
    expect(totalDeLaProyeccion({}, 152500)).toEqual({ pesos: 0, dolares: 0 })
  })
})
