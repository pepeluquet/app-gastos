import { describe, expect, it } from "vitest"
import { convertirMes, convertirRenglon, leerCuota, leerDia, reglaDelGasto, textoAMonto } from "./importar"

// Los textos de estos tests están copiados tal cual de la planilla (Noviembre 26)

describe("textoAMonto", () => {
  it("lee los montos como vienen de la planilla", () => {
    expect(textoAMonto(" $  4.623,02 ")).toBe(462302)
    expect(textoAMonto(" $  1.303.253,82 ")).toBe(130325382)
    expect(textoAMonto("$ 41.690,22")).toBe(4169022)
    expect(textoAMonto("325000")).toBe(32500000)
  })

  it("el guion es cero y el menos adelante es negativo", () => {
    expect(textoAMonto(" $  -   ")).toBe(0)
    expect(textoAMonto("-$  4.325,54 ")).toBe(-432554)
  })

  it("lo que no es un monto da null", () => {
    expect(textoAMonto("")).toBeNull()
    expect(textoAMonto("Pagado")).toBeNull()
    expect(textoAMonto(undefined)).toBeNull()
  })
})

describe("leerCuota", () => {
  it("entiende C.10/12 y 2 de 3", () => {
    expect(leerCuota("C.10/12")).toEqual({ cuota: 10, cuotas: 12 })
    expect(leerCuota(" C.09/09")).toEqual({ cuota: 9, cuotas: 9 })
    expect(leerCuota("2 de 3")).toEqual({ cuota: 2, cuotas: 3 })
  })

  it("lo demás no es cuota", () => {
    expect(leerCuota("")).toBeNull()
    expect(leerCuota("enero")).toBeNull()
    expect(leerCuota("C.13/12")).toBeNull()
  })
})

describe("leerDia", () => {
  it("saca el día de 11-nov y 29/5/26", () => {
    expect(leerDia("11-nov")).toBe(11)
    expect(leerDia("29/5/26")).toBe(29)
  })

  it("un mes suelto o vacío no tiene día", () => {
    expect(leerDia("noviembre")).toBeNull()
    expect(leerDia("")).toBeNull()
  })
})

describe("reglaDelGasto", () => {
  it("sigue las reglas de casas y repartos", () => {
    expect(reglaDelGasto("servicoop sauco")).toEqual({
      categoria: "Servicios",
      casa: "sauco",
      reparto: { persona: "mauri", porcentaje: 100 },
    })
    expect(reglaDelGasto("camuzzi duraznillo")).toMatchObject({ casa: "duraznillo", reparto: { persona: "ina", porcentaje: 50 } })
    expect(reglaDelGasto("netflix").reparto).toEqual({ persona: "mauri", porcentaje: 50 })
    expect(reglaDelGasto("internet").reparto).toEqual({ persona: "ina", monto: 1500000 })
    expect(reglaDelGasto(" Kicks").reparto).toEqual({ persona: "ina", porcentaje: 50 })
  })

  it("sin acentos ni mayúsculas, y sin reparto para lo que es solo mío", () => {
    expect(reglaDelGasto("Autocrédito")).toEqual({ categoria: "Auto" })
    expect(reglaDelGasto(" Suran")).toEqual({ categoria: "Auto" })
  })

  it("lo desconocido va a Otros", () => {
    expect(reglaDelGasto("GRIMOLDI")).toEqual({ categoria: "Otros" })
  })
})

describe("convertirRenglon", () => {
  const diasResumen = { "tarjeta-bbva": 11, "tarjeta-mp": 10 }

  it("un servicio pagado con Mercado Pago", () => {
    const renglon = { nombre: "servicoop sauco", monto: " $  136.192,93 ", vence: "10-nov", medio: "MP" }
    expect(convertirRenglon(renglon, diasResumen)).toEqual({
      item: {
        origen: "manual",
        nombre: "servicoop sauco",
        categoria: "Servicios",
        moneda: "ARS",
        montoEstimado: 13619293,
        montoReal: 13619293,
        vence: 10,
        medioPago: "cuenta-mp",
        pagado: true,
        casa: "sauco",
        reparto: { persona: "mauri", porcentaje: 100 },
      },
    })
  })

  it("una cuota de tarjeta: vence con el resumen y la cuota va en el nombre", () => {
    const renglon = { nombre: "NOTEBOOK - SMARTS", monto: " $  151.158,83 ", cuota: "C.10/12", medio: "tarjeta-bbva" }
    const { item } = convertirRenglon(renglon, diasResumen)
    expect(item.nombre).toBe("NOTEBOOK - SMARTS (cuota 10 de 12)")
    expect(item.vence).toBe(11)
    expect(item.medioPago).toBe("tarjeta-bbva")
    expect(item.categoria).toBe("Otros")
  })

  it("un nombre largo se corta sin perder la cuota (máximo 60 letras)", () => {
    const renglon = { nombre: "x".repeat(70), monto: "$ 100,00", cuota: "1 de 6", medio: "tarjeta-mp" }
    const { item } = convertirRenglon(renglon, diasResumen)
    expect(item.nombre).toHaveLength(60)
    expect(item.nombre.endsWith("(cuota 1 de 6)")).toBe(true)
  })

  it("el reparto del renglón reemplaza al de la regla", () => {
    const renglon = { nombre: "internet", monto: " $  31.900,00 ", vence: "10-may", medio: "mp", reparto: { persona: "ina", monto: 1200000 } }
    expect(convertirRenglon(renglon).item.reparto).toEqual({ persona: "ina", monto: 1200000 })
  })

  it("un renglón puede sacar el reparto de la regla, cambiar la categoría y decir quién pagó", () => {
    const aguinaldo = { nombre: "aguinaldo aldana", monto: " $  130.500,00 ", vence: "10-jun", medio: "mp", reparto: null }
    expect(convertirRenglon(aguinaldo).item.reparto).toBeUndefined()
    expect(convertirRenglon(aguinaldo).item.categoria).toBe("Casa")

    const credito = {
      nombre: "credito",
      monto: " $  356.200,00 ",
      vence: "10-jun",
      medio: "mp",
      categoria: "Casa",
      pagaQuien: "ina",
      reparto: { persona: "ina", porcentaje: 50 },
    }
    expect(convertirRenglon(credito).item).toMatchObject({ categoria: "Casa", pagaQuien: "ina", reparto: { persona: "ina", porcentaje: 50 } })
  })

  it("el resumen de una tarjeta va a la categoría Tarjetas", () => {
    expect(reglaDelGasto("Resumen tarjeta Mercado Pago")).toEqual({ categoria: "Tarjetas" })
  })

  it("avisa por qué no se puede guardar un renglón", () => {
    const base = { nombre: "gym", monto: " $  57.000,00 ", vence: "10-nov", medio: "mp" }
    expect(convertirRenglon({ ...base, monto: " $  -   " })).toEqual({ omitido: "el monto es cero" })
    expect(convertirRenglon({ ...base, monto: "-$  3.000,00 " })).toEqual({ omitido: "el monto es negativo" })
    expect(convertirRenglon({ ...base, monto: "?" })).toEqual({ omitido: "el monto no se entiende" })
    expect(convertirRenglon({ ...base, medio: "mp y bbva" })).toEqual({ omitido: "no dice con qué se pagó" })
    expect(convertirRenglon({ ...base, vence: "noviembre" })).toEqual({ omitido: "no tiene día de vencimiento" })
    expect(convertirRenglon({ ...base, medio: "tarjeta-mp" }, {})).toEqual({ omitido: "no tiene día de vencimiento" })
    expect(convertirRenglon({ ...base, nombre: "  " })).toEqual({ omitido: "no tiene nombre" })
  })
})

describe("convertirMes", () => {
  const resultado = convertirMes({
    resumenes: { "tarjeta-bbva": "11-nov", "tarjeta-mp": "10-nov", "cuenta-mp": "1-nov" },
    cobros: [
      { nombre: "Alquiler Sauco", persona: "mauri", monto: " $  500.000,00 " },
      { nombre: "Vacío", persona: "mauri", monto: " $  -   " },
    ],
    renglones: [
      { nombre: "GRIMOLDI", monto: " $  11.000,00 ", cuota: "C.06/09", medio: "tarjeta-bbva" },
      { nombre: "camuzzi duraznillo", monto: " $  82.298,25 ", vence: "12-nov", medio: "BBVA" },
      { nombre: "avalian", monto: "", vence: "16-nov", medio: "BBVA" },
    ],
  })

  it("el mes: días de los resúmenes, cobros con monto y ya cobrado", () => {
    expect(resultado.mes).toEqual({
      dolarTarjeta: null,
      diasResumen: { "tarjeta-bbva": 11, "tarjeta-mp": 10 }, // la cuenta no es un resumen: no va
      cobros: [{ nombre: "Alquiler Sauco", persona: "mauri", monto: 50000000 }],
      cobradoMauri: true,
    })
  })

  it("los gastos convertidos y los omitidos con su motivo", () => {
    expect(resultado.items.map(({ nombre, montoReal, vence }) => [nombre, montoReal, vence])).toEqual([
      ["GRIMOLDI (cuota 6 de 9)", 1100000, 11],
      ["camuzzi duraznillo", 8229825, 12],
    ])
    expect(resultado.omitidos).toEqual([{ nombre: "avalian", monto: "", motivo: "el monto no se entiende" }])
  })
})

describe("prepararImportacion", () => {
  it("ordena los meses, descarta ids raros y calcula lo que pagué yo", async () => {
    const { prepararImportacion } = await import("./importar")
    const renglon = (nombre, monto, extra = {}) => ({ nombre, monto, vence: "10-may", medio: "mp", ...extra })
    const meses = prepararImportacion({
      "2026-06": { renglones: [renglon("gym", "100,00")] },
      "2026-05": {
        renglones: [
          renglon("gym", "200,00"),
          renglon("credito", "1.000,00", { pagaQuien: "ina", reparto: { persona: "ina", porcentaje: 50 } }),
          renglon("nada", " $  -   "),
        ],
      },
      "mayo": { renglones: [renglon("gym", "1,00")] },
    })
    expect(meses.map(({ mesId, total, items, omitidos }) => [mesId, total, items.length, omitidos.length])).toEqual([
      ["2026-05", 20000, 2, 1], // lo que pagó Ina no suma
      ["2026-06", 10000, 1, 0],
    ])
  })
})
