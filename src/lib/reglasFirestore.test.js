import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { CATEGORIAS, MEDIOS_DE_PAGO, MONEDAS } from "./gastoFijo"
import { CASAS, PERSONAS } from "./repartos"
import { FONDOS } from "./inversiones"
import { LARGO_MAXIMO_NOTA, TIPOS_DE_MOVIMIENTO } from "./cuentaIna"
import { HORAS_MAXIMAS } from "./horasAldana"
import { MAXIMO_DE_OTROS } from "./resumenGeneral"
import { UID_PEPE } from "./perfiles"

// firestore.rules repite las listas de gastoFijo.js (las reglas no pueden importar código).
// Si alguien cambia una lista en un solo lugar, la app dejaría de poder guardar: este test lo avisa.
const reglas = readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8")

function aLista(texto) {
  return texto.split(",").map((valor) => valor.trim().replaceAll("'", ""))
}

// Lee la lista de una función de las reglas, ej.: function esMoneda(valor) { return valor in ['ARS', 'USD']; }
function listaDeLaFuncion(nombre) {
  const encontrada = new RegExp(`function ${nombre}\\(valor\\) \\{\\s*return valor in \\[([^\\]]*)\\]`).exec(reglas)
  if (!encontrada) throw new Error(`No encontré la función "${nombre}" con su lista en firestore.rules`)
  return aLista(encontrada[1])
}

describe("firestore.rules coincide con gastoFijo.js", () => {
  it("tiene las mismas categorías", () => {
    expect(listaDeLaFuncion("esCategoria")).toEqual(CATEGORIAS)
  })

  it("tiene las mismas monedas", () => {
    expect(listaDeLaFuncion("esMoneda")).toEqual(MONEDAS)
  })

  it("tiene los mismos medios de pago", () => {
    expect(listaDeLaFuncion("esMedioPago")).toEqual(MEDIOS_DE_PAGO.map((medio) => medio.id))
  })

  it("tiene las mismas tarjetas", () => {
    const tarjetas = MEDIOS_DE_PAGO.filter((medio) => medio.tipo === "tarjeta").map((medio) => medio.id)
    expect(listaDeLaFuncion("esTarjeta")).toEqual(tarjetas)
  })

  it("el día de vencimiento de los resúmenes acepta justo las tarjetas", () => {
    const encontrada = /diasResumen\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)/.exec(reglas)
    expect(encontrada).not.toBeNull()
    const tarjetas = MEDIOS_DE_PAGO.filter((medio) => medio.tipo === "tarjeta").map((medio) => medio.id)
    expect(aLista(encontrada[1])).toEqual(tarjetas)
    // Y cada tarjeta tiene su chequeo de día
    for (const tarjeta of tarjetas) {
      expect(reglas).toContain(`esDia(mes.diasResumen['${tarjeta}'])`)
    }
  })
})

describe("firestore.rules coincide con repartos.js", () => {
  it("tiene las mismas casas", () => {
    expect(listaDeLaFuncion("esCasa")).toEqual(CASAS.map((casa) => casa.id))
  })

  it("tiene las mismas personas, y se reparte con todas menos yo", () => {
    const ids = PERSONAS.map((persona) => persona.id)
    expect(listaDeLaFuncion("esPersona")).toEqual(ids)
    expect(listaDeLaFuncion("esOtraPersona")).toEqual(ids.filter((id) => id !== "yo"))
  })
})

describe("firestore.rules está bien armado", () => {
  // Atrapa archivos pegados dos veces o mal editados (pasó el 2026-12-05 con un reemplazo de texto)
  it("cada función aparece una sola vez", () => {
    const nombres = [...reglas.matchAll(/function (\w+)\(/g)].map((encontrada) => encontrada[1])
    expect(nombres.length).toBeGreaterThan(0)
    expect(new Set(nombres).size).toBe(nombres.length)
  })

  it("las llaves que abren y cierran están parejas", () => {
    expect(reglas.split("{").length).toBe(reglas.split("}").length)
  })

  // Una regla como match /{coleccion}/{documento=**} deja escribir cualquier colección sin validar.
  // Sin ella, todo lo que no tiene su regla queda negado.
  it("no tiene reglas con comodín que abran cualquier colección", () => {
    expect(reglas).not.toMatch(/match \/\{\w+\}\/\{\w+=\*\*\}/)
  })

  // Como lo que no tiene regla queda negado, una colección nueva sin regla haría fallar la app.
  it("cada colección que usa la app tiene su regla", () => {
    const hooks = import.meta.glob("../hooks/*.js", { query: "?raw", import: "default", eager: true })
    const codigo = Object.values(hooks).join("\n")
    const colecciones = new Set(
      [...codigo.matchAll(/(?:collection|doc)\([^)]*?"usuarios", uid, "(\w+)"/g)].map((encontrada) => encontrada[1])
    )
    expect(colecciones.size).toBeGreaterThan(0)
    for (const coleccion of colecciones) {
      expect(reglas, `falta la regla de "${coleccion}"`).toMatch(new RegExp(`match /${coleccion}/`))
    }
  })
})

describe("firestore.rules coincide con inversiones.js", () => {
  it("tiene los mismos fondos", () => {
    expect(listaDeLaFuncion("esFondo")).toEqual(FONDOS)
  })
})

describe("firestore.rules coincide con cuentaIna.js", () => {
  it("tiene los mismos tipos de movimiento y el mismo largo de nota", () => {
    const encontrada = /movimiento\.tipo in \[([^\]]*)\]/.exec(reglas)
    expect(encontrada).not.toBeNull()
    expect(aLista(encontrada[1])).toEqual(TIPOS_DE_MOVIMIENTO)
    expect(reglas).toContain(`movimiento.nota.size() <= ${LARGO_MAXIMO_NOTA}`)
  })
})

describe("firestore.rules acepta los pagos con tarjeta (pagoConTarjeta.js)", () => {
  it("los gastos del mes pueden tener conTarjeta, revisado por tienePagoConTarjetaValido", () => {
    expect(reglas).toContain("'conTarjeta',")
    expect(reglas).toContain("&& tienePagoConTarjetaValido(item)")
    expect(reglas).toContain("esTarjeta(item.conTarjeta) && item.pagado == true")
    expect(reglas).toContain("(!esTarjeta(item.medioPago) || item.medioPago == item.conTarjeta)")
  })
})

describe("firestore.rules acepta las horas de Aldana (horasAldana.js)", () => {
  it("los gastos del mes pueden guardar horas y valorHora, con el mismo máximo de horas", () => {
    expect(reglas).toContain("'horas', 'valorHora']))")
    expect(reglas).toContain("&& tieneHorasValidas(item)")
    expect(reglas).toContain(`item.horas <= ${HORAS_MAXIMAS}`)
  })

  it("la configuración puede guardar el valor hora", () => {
    expect(reglas).toContain("hasOnly(['dolarTarjeta', 'valorHoraAldana'])")
    expect(reglas).toContain("esCentavosPositivos(config.valorHoraAldana)")
  })
})

describe("firestore.rules: quién puede entrar (perfiles.js)", () => {
  it("la cuenta de Pepe (perfil completo) e Ina están permitidas, y cada una ve solo lo suyo", () => {
    expect(reglas).toContain(`'${UID_PEPE}'`)
    expect(reglas).toContain("'lL3QBxLPjZNcFvV0uuFZwLkpfsq2'")
    expect(reglas).toContain("return esUsuarioPermitido() && request.auth.uid == uid;")
  })
})

describe("firestore.rules coincide con resumenGeneral.js", () => {
  it("acepta el resumen general en el mes", () => {
    expect(reglas).toContain("'resumenGeneral'")
    expect(reglas).toContain("esResumenGeneralValido(mes.resumenGeneral)")
  })

  it("la lista de otros tiene el mismo máximo", () => {
    const encontrada = /resumen\.otros\.size\(\) <= (\d+)/.exec(reglas)
    expect(encontrada).not.toBeNull()
    expect(Number(encontrada[1])).toBe(MAXIMO_DE_OTROS)
  })
})
