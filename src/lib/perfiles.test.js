import { describe, expect, it } from "vitest"
import { MEDIOS_DE_PAGO } from "./gastoFijo"
import { cuentasDelPerfil, mediosDelPerfil, PERFILES, perfilDe, tarjetasDelPerfil, tieneSeccion, UID_PEPE } from "./perfiles"

const ids = (medios) => medios.map((medio) => medio.id)

describe("perfilDe", () => {
  it("Pepe tiene el perfil completo; cualquier otra cuenta, el simple", () => {
    expect(perfilDe(UID_PEPE)).toBe(PERFILES.completo)
    expect(perfilDe("uid-de-ina")).toBe(PERFILES.simple)
  })
})

describe("secciones y opciones de cada perfil", () => {
  it("Pepe ve todo: Resúmenes, Inversiones, repartos y Aldana", () => {
    for (const seccion of ["mes", "fijos", "cuotas", "resumenes", "anual", "inversiones", "importar"]) {
      expect(tieneSeccion(PERFILES.completo, seccion)).toBe(true)
    }
    expect(PERFILES.completo.repartos).toBe(true)
    expect(PERFILES.completo.aldana).toBe(true)
  })

  it("Ina: Mes, Gastos fijos, Cuotas y Anual; sin repartos ni Aldana", () => {
    const secciones = ["mes", "fijos", "cuotas", "resumenes", "anual", "inversiones", "importar"]
    expect(secciones.filter((seccion) => tieneSeccion(PERFILES.simple, seccion))).toEqual([
      "mes",
      "fijos",
      "cuotas",
      "anual",
    ])
    expect(PERFILES.simple.repartos).toBe(false)
    expect(PERFILES.simple.aldana).toBe(false)
  })
})

describe("medios de cada perfil", () => {
  it("Pepe: Tarjeta BBVA, Tarjeta MP, Cuenta MP y Cuenta BBVA", () => {
    expect(ids(tarjetasDelPerfil(PERFILES.completo))).toEqual(["tarjeta-bbva", "tarjeta-mp"])
    expect(ids(cuentasDelPerfil(PERFILES.completo))).toEqual(["cuenta-mp", "cuenta-bbva"])
  })

  it("Ina: Tarjeta 365, Débito Banco Provincia y Cuenta Mercado Pago", () => {
    expect(ids(tarjetasDelPerfil(PERFILES.simple))).toEqual(["tarjeta-365"])
    expect(ids(cuentasDelPerfil(PERFILES.simple))).toEqual(["cuenta-provincia", "cuenta-mp"])
  })

  it("todos los medios de los perfiles existen en MEDIOS_DE_PAGO", () => {
    for (const perfil of Object.values(PERFILES)) {
      expect(mediosDelPerfil(perfil).every(Boolean)).toBe(true)
    }
  })

  it("cada medio de MEDIOS_DE_PAGO lo usa algún perfil", () => {
    const usados = new Set(Object.values(PERFILES).flatMap((perfil) => perfil.medios))
    expect(MEDIOS_DE_PAGO.filter((medio) => !usados.has(medio.id))).toEqual([])
  })
})
