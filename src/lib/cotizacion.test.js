import { describe, expect, it } from "vitest"
import { leerCotizacion, traerDolarOficial, URL_DOLAR_OFICIAL } from "./cotizacion"

// Así responde dolarapi.com (el 2026-12-06)
const RESPUESTA = {
  moneda: "USD",
  casa: "oficial",
  nombre: "Oficial",
  compra: 1595,
  venta: 1645,
  fechaActualizacion: "2026-12-04T18:00:00.000Z",
}

describe("leerCotizacion", () => {
  it("toma el valor de venta en centavos y la fecha", () => {
    expect(leerCotizacion(RESPUESTA)).toEqual({ centavos: 164500, fecha: "2026-12-04" })
  })

  it("redondea los centavos (1621,955 → 162196)", () => {
    expect(leerCotizacion({ venta: 1621.955 }).centavos).toBe(162196)
  })

  it("sin fecha válida, la fecha queda null", () => {
    expect(leerCotizacion({ venta: 1645 })).toEqual({ centavos: 164500, fecha: null })
    expect(leerCotizacion({ venta: 1645, fechaActualizacion: "ayer" }).fecha).toBe(null)
  })

  it("devuelve null si no hay un valor de venta que sirva", () => {
    expect(leerCotizacion(null)).toBe(null)
    expect(leerCotizacion({})).toBe(null)
    expect(leerCotizacion({ venta: "1645" })).toBe(null)
    expect(leerCotizacion({ venta: 0 })).toBe(null)
    expect(leerCotizacion({ venta: Number.NaN })).toBe(null)
  })
})

describe("traerDolarOficial", () => {
  const responder = (cuerpo, ok = true) => async (url) => {
    expect(url).toBe(URL_DOLAR_OFICIAL)
    return { ok, status: ok ? 200 : 503, json: async () => cuerpo }
  }

  it("devuelve la cotización cuando el servicio responde bien", async () => {
    await expect(traerDolarOficial(responder(RESPUESTA))).resolves.toEqual({ centavos: 164500, fecha: "2026-12-04" })
  })

  it("lanza un error si el servicio falla o la respuesta no sirve", async () => {
    await expect(traerDolarOficial(responder(RESPUESTA, false))).rejects.toThrow("503")
    await expect(traerDolarOficial(responder({ venta: null }))).rejects.toThrow("venta")
  })

  it("lanza un error si no hay conexión", async () => {
    const sinConexion = async () => {
      throw new TypeError("Failed to fetch")
    }
    await expect(traerDolarOficial(sinConexion)).rejects.toThrow("Failed to fetch")
  })
})
