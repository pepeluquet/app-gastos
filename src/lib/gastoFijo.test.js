import { describe, expect, it } from "vitest"
import { FORMULARIO_VACIO, gastoAFormulario, nombreMedioPago, prepararGastoFijo } from "./gastoFijo"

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

describe("gastoAFormulario", () => {
  it("arma los textos del formulario a partir de un gasto guardado", () => {
    const guardado = { id: "abc", nombre: "Netflix", categoria: "Suscripciones", moneda: "USD",
      montoEstimado: 1326, diaVencimiento: 15, medioPago: "tarjeta-mp", activo: false }
    expect(gastoAFormulario(guardado)).toEqual({ nombre: "Netflix", categoria: "Suscripciones", moneda: "USD",
      monto: "13,26", diaVencimiento: "15", medioPago: "tarjeta-mp" })
  })

  it("ida y vuelta con prepararGastoFijo devuelve el mismo gasto", () => {
    const { gasto } = prepararGastoFijo(formularioValido)
    expect(prepararGastoFijo(gastoAFormulario(gasto)).gasto).toEqual(gasto)
  })
})

describe("FORMULARIO_VACIO", () => {
  it("arranca en pesos y sin datos, así obliga a elegir categoría y medio", () => {
    const { errores } = prepararGastoFijo(FORMULARIO_VACIO)
    expect(Object.keys(errores).sort()).toEqual(["categoria", "diaVencimiento", "medioPago", "monto", "nombre"])
  })
})

describe("nombreMedioPago", () => {
  it("muestra el nombre de las tarjetas tal cual y antepone Cuenta a las cuentas", () => {
    expect(nombreMedioPago("tarjeta-bbva")).toBe("Tarjeta BBVA")
    expect(nombreMedioPago("cuenta-bbva")).toBe("Cuenta BBVA")
    expect(nombreMedioPago("cuenta-mp")).toBe("Cuenta Mercado Pago")
  })
})
