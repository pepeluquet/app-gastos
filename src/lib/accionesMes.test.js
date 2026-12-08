import { describe, expect, it } from "vitest"
import {
  cambiosAlDeshacerPago,
  cambiosAlDeshacerPagoResumen,
  cambiosAlPagar,
  cambiosAlCambiarMedio,
  cambiosAlPagarResumen,
  mediosPosibles,
  prepararDiaResumen,
  prepararMontoReal,
  textoInicialDelMonto,
} from "./accionesMes"
import { PERFILES } from "./perfiles"
import { estadoDelItem } from "./mes"

function item(cambios = {}) {
  return { id: "x", nombre: "Internet", moneda: "ARS", montoEstimado: 3880000, montoReal: null, pagado: false, ...cambios }
}

describe("prepararMontoReal", () => {
  it("convierte el texto a centavos", () => {
    expect(prepararMontoReal("40.000")).toEqual({ centavos: 4000000, error: null })
    expect(prepararMontoReal(" 13,26 ")).toEqual({ centavos: 1326, error: null })
  })

  it("vacío vuelve a Estimado (null), sin error", () => {
    expect(prepararMontoReal("")).toEqual({ centavos: null, error: null })
    expect(prepararMontoReal("   ")).toEqual({ centavos: null, error: null })
  })

  it("rechaza textos inválidos, el punto decimal y el cero", () => {
    expect(prepararMontoReal("abc").error).toBeTruthy()
    expect(prepararMontoReal("1234.56").error).toBeTruthy()
    expect(prepararMontoReal("0").error).toBeTruthy()
  })
})

describe("cambiosAlPagar", () => {
  it("sin monto real, guarda el estimado como real", () => {
    expect(cambiosAlPagar(item())).toEqual({ pagado: true, montoReal: 3880000 })
  })

  it("con monto real, lo deja como estaba", () => {
    expect(cambiosAlPagar(item({ montoReal: 4000000 }))).toEqual({ pagado: true, montoReal: 4000000 })
  })

  it("el gasto queda Pagado", () => {
    expect(estadoDelItem({ ...item(), ...cambiosAlPagar(item()) })).toBe("pagado")
  })
})

describe("cambiosAlDeshacerPago", () => {
  it("vuelve a Pendiente, con el monto real que tenía", () => {
    const pagado = { ...item(), ...cambiosAlPagar(item()) }
    const deshecho = { ...pagado, ...cambiosAlDeshacerPago() }
    expect(estadoDelItem(deshecho)).toBe("pendiente")
    expect(deshecho.montoReal).toBe(3880000)
  })
})

describe("pagar y deshacer un resumen entero", () => {
  const items = [
    item({ id: "netflix", montoEstimado: 1326 }),
    item({ id: "spotify", montoEstimado: 674, montoReal: 700 }),
    item({ id: "prime", montoReal: 500, pagado: true }),
  ]

  it("paga solo los que faltaban, con su monto real (o el estimado)", () => {
    expect(cambiosAlPagarResumen(items)).toEqual([
      { id: "netflix", cambios: { pagado: true, montoReal: 1326 } },
      { id: "spotify", cambios: { pagado: true, montoReal: 700 } },
    ])
  })

  it("deshacer toca solo los pagados", () => {
    expect(cambiosAlDeshacerPagoResumen(items)).toEqual([{ id: "prime", cambios: { pagado: false } }])
  })
})

describe("prepararDiaResumen", () => {
  it("acepta días del 1 al 31", () => {
    expect(prepararDiaResumen("8")).toEqual({ dia: 8, error: null })
    expect(prepararDiaResumen(" 31 ")).toEqual({ dia: 31, error: null })
  })

  it("rechaza 0, 32, vacío, decimales y texto", () => {
    for (const texto of ["0", "32", "", "8,5", "ocho"]) {
      expect(prepararDiaResumen(texto).error).toBeTruthy()
    }
  })
})

describe("textoInicialDelMonto", () => {
  it("arranca con el estimado si todavía no hay real", () => {
    expect(textoInicialDelMonto(item())).toBe("38.800")
  })

  it("arranca con el real si ya está cargado", () => {
    expect(textoInicialDelMonto(item({ montoReal: 4012345 }))).toBe("40.123,45")
  })
})

describe("cambiar el medio de pago del mes", () => {
  const gasto = item({ origen: "plantilla", medioPago: "cuenta-bbva" })

  it("un gasto de cuenta solo se pasa a otra cuenta (con tarjeta va al resumen siguiente)", () => {
    expect(mediosPosibles(gasto).map((medio) => medio.id)).toEqual(["cuenta-mp", "cuenta-bbva"])
    expect(cambiosAlCambiarMedio(gasto, "cuenta-mp")).toEqual({ medioPago: "cuenta-mp" })
    expect(cambiosAlCambiarMedio(gasto, "tarjeta-mp")).toBe(null)
  })

  it("un gasto que ya está en un resumen se pasa a cualquier medio", () => {
    const deTarjeta = { ...gasto, medioPago: "tarjeta-bbva" }
    expect(mediosPosibles(deTarjeta)).toHaveLength(4)
    expect(cambiosAlCambiarMedio(deTarjeta, "tarjeta-mp")).toEqual({ medioPago: "tarjeta-mp" })
  })

  it("un gasto ya pagado con tarjeta no cambia de medio", () => {
    expect(mediosPosibles({ ...gasto, pagado: true, conTarjeta: "tarjeta-mp" })).toEqual([])
  })

  it("no cambia nada si es el mismo o uno que no existe", () => {
    expect(cambiosAlCambiarMedio(gasto, "cuenta-bbva")).toBe(null)
    expect(cambiosAlCambiarMedio(gasto, "efectivo")).toBe(null)
  })

  it("en el perfil simple (Ina) ofrece solo sus medios", () => {
    const cuenta = { origen: "plantilla", medioPago: "cuenta-provincia", pagado: false }
    expect(mediosPosibles(cuenta, PERFILES.simple).map((medio) => medio.id)).toEqual(["cuenta-provincia", "cuenta-mp"])
    expect(cambiosAlCambiarMedio(cuenta, "cuenta-bbva", PERFILES.simple)).toBe(null)
    const deTarjeta = { origen: "manual", medioPago: "tarjeta-365", pagado: false }
    expect(mediosPosibles(deTarjeta, PERFILES.simple).map((medio) => medio.id)).toEqual([
      "tarjeta-365",
      "cuenta-provincia",
      "cuenta-mp",
    ])
  })

  it("las cuotas de una compra no se pueden cambiar", () => {
    const cuota = item({ origen: "compra", medioPago: "tarjeta-bbva" })
    expect(mediosPosibles(cuota)).toEqual([])
    expect(cambiosAlCambiarMedio(cuota, "tarjeta-mp")).toBe(null)
  })
})
