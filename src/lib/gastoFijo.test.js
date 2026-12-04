import { describe, expect, it } from "vitest"
import { prepararGastoFijo } from "./gastoFijo"

// Lo que llega del formulario: todo es texto, tal como lo escribió el usuario
const formularioValido = {
  nombre: "  Internet  ",
  categoria: "Servicios",
  moneda: "ARS",
  monto: "38.800",
  diaVencimiento: "10",
  medioPago: "cuenta-bbva",
}

describe("prepararGastoFijo con datos válidos", () => {
  it("devuelve el gasto listo para guardar, sin errores", () => {
    const { gasto, errores } = prepararGastoFijo(formularioValido)
    expect(errores).toEqual({})
    expect(gasto).toEqual({
      nombre: "Internet",
      categoria: "Servicios",
      moneda: "ARS",
      montoEstimado: 3880000,
      diaVencimiento: 10,
      medioPago: "cuenta-bbva",
    })
  })

  it("acepta gastos en dólares", () => {
    const { gasto } = prepararGastoFijo({
      ...formularioValido,
      nombre: "Netflix",
      categoria: "Suscripciones",
      moneda: "USD",
      monto: "13,26",
      medioPago: "tarjeta-mp",
    })
    expect(gasto.moneda).toBe("USD")
    expect(gasto.montoEstimado).toBe(1326)
  })
})

describe("prepararGastoFijo con datos inválidos", () => {
  function erroresDe(cambios) {
    const { gasto, errores } = prepararGastoFijo({ ...formularioValido, ...cambios })
    expect(gasto).toBeNull()
    return errores
  }

  it("pide un nombre", () => {
    expect(erroresDe({ nombre: "   " }).nombre).toBeDefined()
  })

  it("rechaza nombres de más de 60 letras", () => {
    expect(erroresDe({ nombre: "a".repeat(61) }).nombre).toBeDefined()
  })

  it("solo acepta categorías de la lista", () => {
    expect(erroresDe({ categoria: "Cualquiera" }).categoria).toBeDefined()
  })

  it("solo acepta ARS o USD", () => {
    expect(erroresDe({ moneda: "EUR" }).moneda).toBeDefined()
  })

  it("pide un monto válido y mayor a cero", () => {
    expect(erroresDe({ monto: "abc" }).monto).toBeDefined()
    expect(erroresDe({ monto: "0" }).monto).toBeDefined()
    expect(erroresDe({ monto: "" }).monto).toBeDefined()
  })

  it("pide un día de vencimiento entre 1 y 31", () => {
    expect(erroresDe({ diaVencimiento: "0" }).diaVencimiento).toBeDefined()
    expect(erroresDe({ diaVencimiento: "32" }).diaVencimiento).toBeDefined()
    expect(erroresDe({ diaVencimiento: "5,5" }).diaVencimiento).toBeDefined()
    expect(erroresDe({ diaVencimiento: "" }).diaVencimiento).toBeDefined()
  })

  it("solo acepta medios de pago de la lista", () => {
    expect(erroresDe({ medioPago: "efectivo" }).medioPago).toBeDefined()
  })

  it("junta todos los errores a la vez, para mostrarlos juntos", () => {
    const errores = erroresDe({ nombre: "", monto: "abc" })
    expect(Object.keys(errores).sort()).toEqual(["monto", "nombre"])
  })
})
