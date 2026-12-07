import { describe, expect, it } from "vitest"
import { CATEGORIAS } from "./gastoFijo"
import { colorDeCasa, colorDePersona, contraste, fondoDeCategoria, mezclarConBlanco } from "./colores"

const LETRA = "#1c1b18" // --foreground de index.css: la letra común de la app
const BLANCO = "#ffffff"

describe("contraste", () => {
  it("va de 1 (mismo color) a 21 (negro y blanco)", () => {
    expect(contraste("#000000", BLANCO)).toBeCloseTo(21)
    expect(contraste("#777777", "#777777")).toBeCloseTo(1)
  })
})

describe("mezclarConBlanco", () => {
  it("con 1 deja el color tal cual y con 0 da blanco", () => {
    expect(mezclarConBlanco("#1E5E3A", 1)).toBe("#1e5e3a")
    expect(mezclarConBlanco("#1E5E3A", 0)).toBe("#ffffff")
  })

  it("con 0.5 queda a mitad de camino", () => {
    expect(mezclarConBlanco("#000000", 0.5)).toBe("#808080")
  })
})

describe("fondoDeCategoria", () => {
  it("es una versión suave del color del gráfico anual", () => {
    expect(fondoDeCategoria("Servicios")).toBe(mezclarConBlanco("#008a17", 0.18))
  })

  it("la letra común se lee bien encima de cada categoría (contraste de 4.5 o más)", () => {
    for (const categoria of [...CATEGORIAS, "Desconocida"]) {
      expect(contraste(fondoDeCategoria(categoria), LETRA), categoria).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe("colores de personas y casas", () => {
  it("cada casa lleva el color de quien la comparte: Sauco el de Mauri, Duraznillo el de Ina", () => {
    expect(colorDeCasa("sauco")).toEqual(colorDePersona("mauri"))
    expect(colorDeCasa("duraznillo")).toEqual(colorDePersona("ina"))
  })

  it("Ina y Mauri tienen colores distintos", () => {
    expect(colorDePersona("ina").fuerte).not.toBe(colorDePersona("mauri").fuerte)
  })

  it("la franja se distingue del blanco (3 o más, lo que se pide para lo que no es letra)", () => {
    for (const persona of ["ina", "mauri"]) {
      expect(contraste(colorDePersona(persona).fuerte, BLANCO), persona).toBeGreaterThanOrEqual(3)
    }
  })

  it("la letra común se lee bien sobre el fondo suave de cada persona", () => {
    for (const persona of ["ina", "mauri"]) {
      expect(contraste(colorDePersona(persona).suave, LETRA), persona).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("sin persona o casa conocida no hay color", () => {
    expect(colorDePersona("yo")).toBeNull()
    expect(colorDeCasa("otra")).toBeNull()
  })
})
