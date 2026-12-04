import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { CATEGORIAS, MEDIOS_DE_PAGO, MONEDAS } from "./gastoFijo"

// firestore.rules repite las listas de gastoFijo.js (las reglas no pueden importar código).
// Si alguien cambia una lista en un solo lugar, la app dejaría de poder guardar: este test lo avisa.
const reglas = readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8")

function listaDeLasReglas(campo) {
  const encontrada = new RegExp(`gasto\\.${campo} in \\[([^\\]]*)\\]`).exec(reglas)
  if (!encontrada) throw new Error(`No encontré la lista de "${campo}" en firestore.rules`)
  return encontrada[1].split(",").map((valor) => valor.trim().replaceAll("'", ""))
}

describe("firestore.rules coincide con gastoFijo.js", () => {
  it("tiene las mismas categorías", () => {
    expect(listaDeLasReglas("categoria")).toEqual(CATEGORIAS)
  })

  it("tiene las mismas monedas", () => {
    expect(listaDeLasReglas("moneda")).toEqual(MONEDAS)
  })

  it("tiene los mismos medios de pago", () => {
    expect(listaDeLasReglas("medioPago")).toEqual(MEDIOS_DE_PAGO.map((medio) => medio.id))
  })
})
