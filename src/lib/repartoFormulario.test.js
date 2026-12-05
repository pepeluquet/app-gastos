import { describe, expect, it } from "vitest"
import {
  describirReparto,
  FORMULARIO_REPARTO_VACIO,
  prepararReparto,
  repartoAFormulario,
  repartoSugeridoParaFormulario,
} from "./repartoFormulario"

function formulario(cambios = {}) {
  return { ...FORMULARIO_REPARTO_VACIO, ...cambios }
}

describe("prepararReparto", () => {
  it("vacío: lo pago yo, sin casa ni reparto", () => {
    expect(prepararReparto(formulario())).toEqual({ datos: { pagaQuien: "yo" }, errores: {} })
  })

  it("casa y porcentaje", () => {
    const { datos } = prepararReparto(
      formulario({ casa: "duraznillo", repartoPersona: "ina", repartoTipo: "porcentaje", repartoValor: " 50 " })
    )
    expect(datos).toEqual({ casa: "duraznillo", pagaQuien: "yo", reparto: { persona: "ina", porcentaje: 50 } })
  })

  it("monto fijo en formato argentino", () => {
    const { datos } = prepararReparto(formulario({ repartoPersona: "ina", repartoTipo: "monto", repartoValor: "15.000" }))
    expect(datos.reparto).toEqual({ persona: "ina", monto: 1500000 })
  })

  it("porcentaje fuera de 1 a 100 o con decimales", () => {
    for (const valor of ["0", "101", "50,5", "", "mitad"]) {
      const { errores } = prepararReparto(formulario({ repartoPersona: "ina", repartoValor: valor }))
      expect(errores.repartoValor, valor).toBeTruthy()
    }
  })

  it("monto vacío o cero", () => {
    for (const valor of ["", "0"]) {
      const { errores } = prepararReparto(formulario({ repartoPersona: "ina", repartoTipo: "monto", repartoValor: valor }))
      expect(errores.repartoValor, valor).toBeTruthy()
    }
  })

  it("si paga Ina, el reparto tiene que ser con Ina", () => {
    const { errores } = prepararReparto(formulario({ pagaQuien: "ina", repartoPersona: "mauri", repartoValor: "50" }))
    expect(errores.repartoPersona).toBe("Si lo paga Ina, el reparto tiene que ser con Ina.")
  })

  it("no se reparte con yo, ni con casas o personas inventadas", () => {
    expect(prepararReparto(formulario({ repartoPersona: "yo", repartoValor: "50" })).errores.repartoPersona).toBeTruthy()
    expect(prepararReparto(formulario({ casa: "otra" })).errores.casa).toBeTruthy()
    expect(prepararReparto(formulario({ pagaQuien: "pepe" })).errores.pagaQuien).toBeTruthy()
  })

  it("soloReparto (compras): ignora casa y quién paga", () => {
    const { datos } = prepararReparto(
      formulario({ casa: "sauco", pagaQuien: "mauri", repartoPersona: "ina", repartoValor: "50" }),
      { soloReparto: true }
    )
    expect(datos).toEqual({ reparto: { persona: "ina", porcentaje: 50 } })
  })

  it("soloReparto sin reparto: nada para guardar", () => {
    expect(prepararReparto(formulario(), { soloReparto: true }).datos).toEqual({})
  })
})

describe("repartoAFormulario", () => {
  it("un gasto viejo, sin estos campos, arranca como pago yo sin reparto", () => {
    expect(repartoAFormulario({ nombre: "Netflix" })).toEqual(FORMULARIO_REPARTO_VACIO)
  })

  it("monto fijo y porcentaje", () => {
    expect(repartoAFormulario({ pagaQuien: "ina", reparto: { persona: "ina", monto: 1500000 } })).toMatchObject({
      pagaQuien: "ina",
      repartoPersona: "ina",
      repartoTipo: "monto",
      repartoValor: "15.000",
    })
    expect(repartoAFormulario({ casa: "sauco", reparto: { persona: "mauri", porcentaje: 100 } })).toMatchObject({
      casa: "sauco",
      repartoTipo: "porcentaje",
      repartoValor: "100",
    })
  })
})

describe("repartoSugeridoParaFormulario", () => {
  it("Sauco y Duraznillo proponen su reparto; sin casa, nada", () => {
    expect(repartoSugeridoParaFormulario("sauco")).toEqual({
      repartoPersona: "mauri",
      repartoTipo: "porcentaje",
      repartoValor: "100",
    })
    expect(repartoSugeridoParaFormulario("duraznillo").repartoPersona).toBe("ina")
    expect(repartoSugeridoParaFormulario("")).toBeNull()
  })
})

describe("describirReparto", () => {
  const pesos = (centavos) => `$ ${centavos / 100}`
  it("arma el texto corto para las listas", () => {
    expect(describirReparto({ casa: "sauco", pagaQuien: "yo", reparto: { persona: "mauri", porcentaje: 100 } }, pesos)).toBe(
      "Sauco · 100 % a Mauri"
    )
    expect(describirReparto({ pagaQuien: "ina", reparto: { persona: "ina", monto: 1500000 } }, pesos)).toBe(
      "Paga Ina · $ 15000 a Ina"
    )
    expect(describirReparto({ pagaQuien: "yo" }, pesos)).toBe("")
  })
})
