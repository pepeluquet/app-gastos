import { describe, expect, it } from "vitest"
import {
  centavosATexto,
  dolaresAPesos,
  formatearDolares,
  formatearPesos,
  formatearPesosConSigno,
  formatearPesosYDolares,
  textoACentavos,
} from "./dinero"

describe("formatearPesosConSigno", () => {
  it("muestra hacia qué lado mueve: + suma, − resta (con el signo menos de verdad)", () => {
    expect(formatearPesosConSigno(8000000)).toBe("+ $ 80.000,00")
    expect(formatearPesosConSigno(-171358)).toBe("− $ 1.713,58")
  })

  it("el cero va sin signo", () => {
    expect(formatearPesosConSigno(0)).toBe("$ 0,00")
  })
})

describe("textoACentavos", () => {
  it("entiende el formato argentino: punto de miles y coma decimal", () => {
    expect(textoACentavos("1.234,56")).toBe(123456)
    expect(textoACentavos("1.234.567,89")).toBe(123456789)
  })

  it("acepta montos sin decimales, sin puntos o con un solo decimal", () => {
    expect(textoACentavos("1234")).toBe(123400)
    expect(textoACentavos("1.234")).toBe(123400)
    expect(textoACentavos("13,26")).toBe(1326)
    expect(textoACentavos("13,5")).toBe(1350)
    expect(textoACentavos("0,99")).toBe(99)
  })

  it("ignora espacios al principio y al final", () => {
    expect(textoACentavos("  500  ")).toBe(50000)
  })

  it("devuelve null si el texto no es un monto válido", () => {
    expect(textoACentavos("")).toBeNull()
    expect(textoACentavos("abc")).toBeNull()
    expect(textoACentavos("-100")).toBeNull()
    expect(textoACentavos("12,345")).toBeNull() // más de 2 decimales
    expect(textoACentavos("1234.56")).toBeNull() // punto como decimal: ambiguo, se rechaza
    expect(textoACentavos("1.23")).toBeNull() // los puntos de miles van cada 3 cifras
    expect(textoACentavos(null)).toBeNull()
  })
})

describe("formatearPesos", () => {
  it("muestra pesos con punto de miles y coma decimal", () => {
    expect(formatearPesos(123456789)).toBe("$ 1.234.567,89")
    expect(formatearPesos(123456)).toBe("$ 1.234,56")
    expect(formatearPesos(50000000)).toBe("$ 500.000,00")
  })

  it("muestra bien los montos chicos y el cero", () => {
    expect(formatearPesos(5)).toBe("$ 0,05")
    expect(formatearPesos(0)).toBe("$ 0,00")
  })

  it("pone el signo adelante en los negativos", () => {
    expect(formatearPesos(-123456)).toBe("-$ 1.234,56")
  })

  it("rechaza montos que no son centavos enteros", () => {
    expect(() => formatearPesos(12.5)).toThrow()
    expect(() => formatearPesos("100")).toThrow()
  })
})

describe("formatearDolares", () => {
  it("muestra dólares con el prefijo US$", () => {
    expect(formatearDolares(1326)).toBe("US$ 13,26")
    expect(formatearDolares(123400)).toBe("US$ 1.234,00")
  })
})

describe("dolaresAPesos", () => {
  it("convierte con el dólar de tarjeta", () => {
    // US$ 13,26 × $ 1.525 = $ 20.221,50
    expect(dolaresAPesos(1326, 152500)).toBe(2022150)
  })

  it("redondea al centavo más cercano", () => {
    // US$ 0,01 × $ 1.525,55 = $ 15,2555 → $ 15,26
    expect(dolaresAPesos(1, 152555)).toBe(1526)
  })

  it("rechaza valores que no son centavos enteros", () => {
    expect(() => dolaresAPesos(13.26, 152500)).toThrow()
    expect(() => dolaresAPesos(1326, 1525.5)).toThrow()
  })
})

describe("centavosATexto", () => {
  it("escribe el monto como lo tipearía el usuario, sin signo de pesos", () => {
    expect(centavosATexto(1326)).toBe("13,26")
    expect(centavosATexto(123456789)).toBe("1.234.567,89")
  })

  it("omite los decimales cuando son cero", () => {
    expect(centavosATexto(3880000)).toBe("38.800")
  })

  it("ida y vuelta con textoACentavos da el mismo número", () => {
    for (const centavos of [1, 99, 1350, 3880000, 152500, 123456789]) {
      expect(textoACentavos(centavosATexto(centavos))).toBe(centavos)
    }
  })
})

describe("formatearPesosYDolares", () => {
  it("muestra solo pesos si no hay dólares sueltos", () => {
    expect(formatearPesosYDolares(4000000, 0)).toBe("$ 40.000,00")
  })

  it("muestra solo dólares si no hay pesos", () => {
    expect(formatearPesosYDolares(0, 1326)).toBe("US$ 13,26")
  })

  it("muestra los dos juntos si hay de ambos", () => {
    expect(formatearPesosYDolares(4000000, 1326)).toBe("$ 40.000,00 + US$ 13,26")
  })

  it("con todo en cero muestra $ 0,00", () => {
    expect(formatearPesosYDolares(0, 0)).toBe("$ 0,00")
  })
})
