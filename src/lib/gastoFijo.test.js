import { describe, expect, it } from "vitest"
import { colorDeTarjeta, FORMULARIO_VACIO, gastoAFormulario, nombreCortoMedioPago, nombreMedioPago, prepararGastoFijo } from"./gastoFijo"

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
      pagaQuien: "yo", // sin casa ni reparto: lo pago yo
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
      monto: "13,26", diaVencimiento: "15", medioPago: "tarjeta-mp",
      casa: "", pagaQuien: "yo", repartoPersona: "", repartoTipo: "porcentaje", repartoValor: "" })
  })

  it("ida y vuelta con prepararGastoFijo devuelve el mismo gasto", () => {
    const { gasto } = prepararGastoFijo(formularioValido)
    expect(prepararGastoFijo(gastoAFormulario(gasto)).gasto).toEqual(gasto)
  })
})

describe("prepararGastoFijo con casa y reparto", () => {
  it("guarda casa, quién paga y reparto", () => {
    const { gasto } = prepararGastoFijo({
      ...formularioValido,
      casa: "sauco",
      pagaQuien: "yo",
      repartoPersona: "mauri",
      repartoTipo: "porcentaje",
      repartoValor: "100",
    })
    expect(gasto).toMatchObject({ casa: "sauco", pagaQuien: "yo", reparto: { persona: "mauri", porcentaje: 100 } })
  })

  it("los errores del reparto se suman a los demás", () => {
    const { gasto, errores } = prepararGastoFijo({ ...formularioValido, nombre: "", repartoPersona: "ina", repartoValor: "" })
    expect(gasto).toBeNull()
    expect(Object.keys(errores).sort()).toEqual(["nombre", "repartoValor"])
  })

  it("ida y vuelta con reparto de monto fijo", () => {
    const { gasto } = prepararGastoFijo({
      ...formularioValido,
      pagaQuien: "ina",
      repartoPersona: "ina",
      repartoTipo: "monto",
      repartoValor: "15.000",
    })
    expect(gasto.reparto).toEqual({ persona: "ina", monto: 1500000 })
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

describe("nombreCortoMedioPago", () => {
  it("abrevia Mercado Pago como MP, para los renglones chicos", () => {
    expect(nombreCortoMedioPago("tarjeta-bbva")).toBe("Tarjeta BBVA")
    expect(nombreCortoMedioPago("tarjeta-mp")).toBe("Tarjeta MP")
    expect(nombreCortoMedioPago("cuenta-mp")).toBe("Cuenta MP")
    expect(nombreCortoMedioPago("cuenta-bbva")).toBe("Cuenta BBVA")
  })

  it("si el medio no existe, muestra el id tal cual", () => {
    expect(nombreCortoMedioPago("efectivo")).toBe("efectivo")
  })
})

// Contraste entre dos colores según WCAG (pautas de accesibilidad web): de 1 (iguales) a 21 (negro y blanco).
// Para letra chica se pide 4.5 o más.
function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255
    return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contraste(hex1, hex2) {
  const [clara, oscura] = [luminancia(hex1), luminancia(hex2)].sort((a, b) => b - a)
  return (clara + 0.05) / (oscura + 0.05)
}

describe("colorDeTarjeta", () => {
  it("da los colores de cada tarjeta, con su etiqueta", () => {
    expect(colorDeTarjeta("tarjeta-bbva")).toMatchObject({ fondo: "#001391", etiqueta: "BBVA" })
    expect(colorDeTarjeta("tarjeta-mp")).toMatchObject({ fondo: "#FFE600", etiqueta: "MP" })
  })

  it("las cuentas no tienen color: así se distingue qué va por tarjeta", () => {
    expect(colorDeTarjeta("cuenta-bbva")).toBeNull()
    expect(colorDeTarjeta("cuenta-mp")).toBeNull()
    expect(colorDeTarjeta("efectivo")).toBeNull()
  })

  it("la letra de cada etiqueta se lee bien sobre su fondo (contraste de 4.5 o más)", () => {
    for (const id of ["tarjeta-bbva", "tarjeta-mp"]) {
      const { fondo, texto } = colorDeTarjeta(id)
      expect(contraste(fondo, texto), id).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("el amarillo sobre blanco NO se lee: por eso se usa de fondo y no como color de letra", () => {
    expect(contraste("#FFE600", "#FFFFFF")).toBeLessThan(1.5)
  })
})
