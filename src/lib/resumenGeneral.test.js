import { describe, expect, it } from "vitest"
import {
  agregarOtro,
  calcularSobrante,
  leerResumenGeneral,
  prepararIngreso,
  prepararOtro,
  quitarOtro,
  RESUMEN_GENERAL_VACIO,
  resumenParaGuardar,
} from "./resumenGeneral"

// Los números del cuadro de la planilla, noviembre 2026 (en centavos)
const noviembre = {
  resumen: { sueldo: 200000000, anses: 18575400, otros: [], incluirIna: true },
  saldoMauri: 73352337, // "Total a cobrar" de Mauri
  saldoIna: -28932554, // negativo: le debo a Ina
  gastos: 161169801,
}

describe("calcularSobrante", () => {
  it("da lo mismo que la planilla de noviembre: $ 1.018.253,82", () => {
    expect(calcularSobrante(noviembre).sobrante).toBe(101825382)
  })

  it("con Ina desactivada, su saldo no entra en la cuenta", () => {
    const resultado = calcularSobrante({ ...noviembre, resumen: { ...noviembre.resumen, incluirIna: false } })
    expect(resultado.ina).toBe(0)
    expect(resultado.sobrante).toBe(101825382 + 28932554)
  })

  it("si Ina me debe (saldo positivo), suma", () => {
    expect(calcularSobrante({ ...noviembre, saldoIna: 1000000 }).sobrante).toBe(101825382 + 28932554 + 1000000)
  })

  it("los otros cobros suman y los otros pagos restan", () => {
    const otros = [
      { id: "a", detalle: "premio oficina", tipo: "cobro", monto: 5000000 },
      { id: "b", detalle: "regalo papá", tipo: "pago", monto: 3000000 },
    ]
    const resultado = calcularSobrante({ ...noviembre, resumen: { ...noviembre.resumen, otros } })
    expect(resultado.totalOtros).toBe(2000000)
    expect(resultado.sobrante).toBe(101825382 + 2000000)
  })

  it("sin sueldo ni ANSES cargados cuentan como cero", () => {
    const resultado = calcularSobrante({ resumen: RESUMEN_GENERAL_VACIO, saldoMauri: 0, saldoIna: 0, gastos: 100 })
    expect(resultado.sobrante).toBe(-100)
  })

  it("si los gastos superan lo que entra, el resultado es negativo (falta plata)", () => {
    expect(calcularSobrante({ ...noviembre, gastos: 400000000 }).sobrante).toBeLessThan(0)
  })
})

describe("prepararIngreso (sueldo y ANSES)", () => {
  it("pasa el texto a centavos", () => {
    expect(prepararIngreso("2.000.000")).toEqual({ monto: 200000000, error: null })
    expect(prepararIngreso("185.754,5")).toEqual({ monto: 18575450, error: null })
  })

  it("vacío se guarda como null: todavía no se cargó", () => {
    expect(prepararIngreso("  ")).toEqual({ monto: null, error: null })
  })

  it("rechaza texto que no es un monto y los negativos", () => {
    expect(prepararIngreso("abc").error).toBeTruthy()
    expect(prepararIngreso("-5").error).toBeTruthy()
  })
})

describe("prepararOtro", () => {
  it("arma un cobro o un pago con su detalle", () => {
    expect(prepararOtro({ detalle: "  regalo papá ", tipo: "pago", monto: "30.000" })).toEqual({
      otro: { detalle: "regalo papá", tipo: "pago", monto: 3000000 },
      errores: {},
    })
  })

  it("pide detalle, tipo válido y monto mayor a cero", () => {
    const { otro, errores } = prepararOtro({ detalle: "", tipo: "regalo", monto: "0" })
    expect(otro).toBeNull()
    expect(Object.keys(errores).sort()).toEqual(["detalle", "monto", "tipo"])
  })

  it("el detalle tiene un largo máximo", () => {
    expect(prepararOtro({ detalle: "a".repeat(61), tipo: "cobro", monto: "1" }).errores.detalle).toBeTruthy()
  })
})

describe("leerResumenGeneral", () => {
  it("un mes sin resumen arranca vacío, con Ina activada", () => {
    expect(leerResumenGeneral(undefined)).toEqual(RESUMEN_GENERAL_VACIO)
    expect(RESUMEN_GENERAL_VACIO.incluirIna).toBe(true)
  })

  it("deja pasar lo bien armado", () => {
    const guardado = {
      sueldo: 200000000,
      anses: null,
      incluirIna: false,
      otros: [{ id: "a", detalle: "premio", tipo: "cobro", monto: 100 }],
    }
    expect(leerResumenGeneral(guardado)).toEqual(guardado)
  })

  it("descarta lo mal armado en vez de romper la pantalla", () => {
    const leido = leerResumenGeneral({
      sueldo: "mucho",
      anses: 1.5,
      incluirIna: "sí",
      otros: [
        { id: "a", detalle: "bien", tipo: "cobro", monto: 100 },
        { id: "b", detalle: "sin monto", tipo: "cobro" },
        { id: "c", detalle: "tipo raro", tipo: "regalo", monto: 100 },
      ],
    })
    expect(leido).toEqual({
      sueldo: null,
      anses: null,
      incluirIna: true,
      otros: [{ id: "a", detalle: "bien", tipo: "cobro", monto: 100 }],
    })
  })
})

describe("resumenParaGuardar", () => {
  it("se queda solo con los campos que aceptan las reglas (lo demás haría fallar el guardado)", () => {
    const enPantalla = {
      sueldo: 200000000,
      anses: null,
      incluirIna: false,
      otros: [{ id: "a", detalle: "premio", tipo: "cobro", monto: 100, editando: true }],
      calculado: 123,
    }
    expect(resumenParaGuardar(enPantalla)).toEqual({
      sueldo: 200000000,
      anses: null,
      incluirIna: false,
      otros: [{ id: "a", detalle: "premio", tipo: "cobro", monto: 100 }],
    })
  })
})

describe("agregarOtro y quitarOtro", () => {
  const premio = { detalle: "premio", tipo: "cobro", monto: 100 }

  it("agrega al final con su id, sin tocar el resumen original", () => {
    const nuevo = agregarOtro(RESUMEN_GENERAL_VACIO, premio, "x1")
    expect(nuevo.otros).toEqual([{ id: "x1", ...premio }])
    expect(RESUMEN_GENERAL_VACIO.otros).toEqual([])
  })

  it("no pasa del máximo que aceptan las reglas", () => {
    let resumen = RESUMEN_GENERAL_VACIO
    for (let i = 0; i < 25; i++) resumen = agregarOtro(resumen, premio, `id${i}`)
    expect(resumen.otros).toHaveLength(20)
  })

  it("quita por id", () => {
    const resumen = agregarOtro(agregarOtro(RESUMEN_GENERAL_VACIO, premio, "a"), premio, "b")
    expect(quitarOtro(resumen, "a").otros.map((otro) => otro.id)).toEqual(["b"])
  })
})
