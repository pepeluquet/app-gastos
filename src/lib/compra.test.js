import { describe, expect, it } from "vitest"
import {
  compraAFormulario,
  esCompraMostrable,
  estadoDeCompra,
  fechasDelFormulario,
  ordenarCompras,
  prepararCompra,
  TARJETAS,
} from "./compra"

const HOY = "2026-12"

function formulario(cambios = {}) {
  return {
    descripcion: "Heladera",
    categoria: "Casa",
    tarjeta: "tarjeta-bbva",
    moneda: "ARS",
    monto: "50.000",
    cuotas: "12",
    cuotaActual: "9",
    casa: "",
    pagaQuien: "yo",
    repartoPersona: "",
    repartoTipo: "porcentaje",
    repartoValor: "",
    ...cambios,
  }
}

function compra(cambios = {}) {
  return {
    id: "c1",
    descripcion: "Heladera",
    categoria: "Casa",
    tarjeta: "tarjeta-bbva",
    moneda: "ARS",
    montoCuota: 5000000,
    cuotas: 12,
    primeraCuota: "2026-04",
    activo: true,
    ...cambios,
  }
}

describe("TARJETAS", () => {
  it("son solo los medios de pago de tipo tarjeta (de todos los perfiles)", () => {
    expect(TARJETAS.map((t) => t.id)).toEqual(["tarjeta-bbva", "tarjeta-mp", "tarjeta-365"])
  })
})

describe("prepararCompra", () => {
  it("convierte el formulario a la compra a guardar", () => {
    expect(prepararCompra(formulario(), HOY)).toEqual({
      compra: {
        descripcion: "Heladera",
        categoria: "Casa",
        tarjeta: "tarjeta-bbva",
        moneda: "ARS",
        montoCuota: 5000000,
        cuotas: 12,
        primeraCuota: "2026-04", // pago la 9 en diciembre → la 1 fue en abril
      },
      errores: {},
    })
  })

  it("cuota actual 0: la primera cuota llega el mes que viene", () => {
    expect(prepararCompra(formulario({ cuotaActual: "0" }), HOY).compra.primeraCuota).toBe("2027-01")
  })

  it("acepta montos en dólares", () => {
    const { compra: enDolares } = prepararCompra(formulario({ moneda: "USD", monto: "20,50" }), HOY)
    expect(enDolares).toMatchObject({ moneda: "USD", montoCuota: 2050 })
  })

  it("marca cada campo con error", () => {
    const { compra: resultado, errores } = prepararCompra(
      { descripcion: " ", categoria: "", tarjeta: "cuenta-bbva", moneda: "ARS", monto: "0", cuotas: "0", cuotaActual: "" },
      HOY
    )
    expect(resultado).toBeNull()
    expect(Object.keys(errores).sort()).toEqual(["categoria", "cuotaActual", "cuotas", "descripcion", "monto", "tarjeta"])
  })

  it("las cuotas van de 1 a 72", () => {
    expect(prepararCompra(formulario({ cuotas: "73", cuotaActual: "1" }), HOY).errores.cuotas).toBeTruthy()
    expect(prepararCompra(formulario({ cuotas: "1", cuotaActual: "1" }), HOY).errores).toEqual({})
  })

  it("la cuota actual no puede pasarse de la cantidad de cuotas", () => {
    expect(prepararCompra(formulario({ cuotaActual: "13" }), HOY).errores.cuotaActual).toBeTruthy()
  })
})

describe("prepararCompra con reparto", () => {
  it("guarda solo el reparto (ni casa ni quién paga)", () => {
    const { compra: resultado } = prepararCompra(
      formulario({ casa: "sauco", pagaQuien: "ina", repartoPersona: "ina", repartoValor: "50" }),
      HOY
    )
    expect(resultado.reparto).toEqual({ persona: "ina", porcentaje: 50 })
    expect(resultado).not.toHaveProperty("casa")
    expect(resultado).not.toHaveProperty("pagaQuien")
  })

  it("ida y vuelta con reparto", () => {
    const conReparto = compra({ reparto: { persona: "mauri", porcentaje: 50 } })
    const { id: _id, activo: _activo, ...guardada } = conReparto
    expect(prepararCompra(compraAFormulario(conReparto, HOY), HOY).compra).toEqual(guardada)
  })
})

describe("fechasDelFormulario", () => {
  it("calcula la primera y la última cuota con solo cuotas y cuota actual", () => {
    expect(fechasDelFormulario({ cuotas: "12", cuotaActual: "9" }, HOY)).toEqual({
      primeraCuota: "2026-04",
      ultimoMes: "2027-03",
    })
  })

  it("si falta o está mal alguno de los dos, null", () => {
    expect(fechasDelFormulario({ cuotas: "", cuotaActual: "9" }, HOY)).toBeNull()
    expect(fechasDelFormulario({ cuotas: "12", cuotaActual: "13" }, HOY)).toBeNull()
  })
})

describe("compraAFormulario", () => {
  it("vuelve a dar los textos del formulario, con la cuota de este mes", () => {
    expect(compraAFormulario(compra(), HOY)).toEqual(formulario())
  })

  it("ida y vuelta da la misma compra", () => {
    const { id: _id, activo: _activo, ...guardada } = compra()
    expect(prepararCompra(compraAFormulario(compra(), HOY), HOY).compra).toEqual(guardada)
  })
})

describe("estadoDeCompra", () => {
  it("en curso: qué cuota va y cuándo termina", () => {
    expect(estadoDeCompra(compra(), HOY)).toEqual({ tipo: "en-curso", cuota: 9, ultimoMes: "2027-03" })
  })

  it("todavía no empezó", () => {
    expect(estadoDeCompra(compra({ primeraCuota: "2027-01" }), HOY)).toEqual({
      tipo: "por-empezar",
      primeraCuota: "2027-01",
    })
  })

  it("ya terminó", () => {
    expect(estadoDeCompra(compra({ cuotas: 3 }), HOY)).toEqual({ tipo: "terminada", ultimoMes: "2026-06" })
  })
})

describe("ordenarCompras", () => {
  it("activas primero, las que terminan antes arriba, después las terminadas y las desactivadas", () => {
    const compras = [
      compra({ id: "desactivada", activo: false }),
      compra({ id: "termino", cuotas: 3 }),
      compra({ id: "larga", cuotas: 24 }),
      compra({ id: "corta" }),
      compra({ id: "futura", primeraCuota: "2027-02" }),
    ]
    expect(ordenarCompras(compras, HOY).map((c) => c.id)).toEqual([
      "corta", // termina 2027-03
      "larga", // termina 2028-03
      "futura", // termina 2028-01 pero todavía no empezó
      "termino",
      "desactivada",
    ])
  })
})

describe("esCompraMostrable", () => {
  it("acepta una compra bien formada y rechaza montos o meses rotos", () => {
    expect(esCompraMostrable(compra())).toBe(true)
    expect(esCompraMostrable(compra({ montoCuota: 10.5 }))).toBe(false)
    expect(esCompraMostrable(compra({ cuotas: 0 }))).toBe(false)
    expect(esCompraMostrable(compra({ primeraCuota: "abril" }))).toBe(false)
  })
})
