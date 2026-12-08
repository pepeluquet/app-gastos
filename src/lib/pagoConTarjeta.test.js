import { describe, expect, it } from "vitest"
import {
  cambiosAlPagarConTarjeta,
  comprasConTarjetaDelMes,
  gastoEnElResumenSiguiente,
  gastosConTarjetaDelMesAnterior,
  idEnElResumen,
  mesDelResumen,
  puedePagarseConTarjeta,
} from "./pagoConTarjeta"

const camuzzi = {
  id: "abc",
  origen: "plantilla",
  gastoFijoId: "f1",
  nombre: "camuzzi sauco",
  categoria: "Servicios",
  moneda: "ARS",
  montoEstimado: 7829930,
  montoReal: null,
  vence: 12,
  medioPago: "cuenta-bbva",
  pagado: false,
  pagaQuien: "yo",
  casa: "sauco",
  reparto: { persona: "mauri", porcentaje: 100 },
}

describe("puedePagarseConTarjeta", () => {
  it("sí, un gasto de cuenta que pago yo y no está pagado", () => {
    expect(puedePagarseConTarjeta(camuzzi)).toBe(true)
  })

  it("no si ya es de tarjeta, es una cuota, lo paga otro o ya está pagado", () => {
    expect(puedePagarseConTarjeta({ ...camuzzi, medioPago: "tarjeta-mp" })).toBe(false)
    expect(puedePagarseConTarjeta({ ...camuzzi, origen: "compra" })).toBe(false)
    expect(puedePagarseConTarjeta({ ...camuzzi, pagaQuien: "ina" })).toBe(false)
    expect(puedePagarseConTarjeta({ ...camuzzi, pagado: true })).toBe(false)
  })
})

describe("cambiosAlPagarConTarjeta", () => {
  it("queda pagado con la tarjeta y el monto escrito", () => {
    expect(cambiosAlPagarConTarjeta(camuzzi, "tarjeta-mp", 8000000)).toEqual({
      pagado: true,
      montoReal: 8000000,
      conTarjeta: "tarjeta-mp",
    })
  })

  it("sin monto escrito usa el estimado", () => {
    expect(cambiosAlPagarConTarjeta(camuzzi, "tarjeta-bbva", null).montoReal).toBe(7829930)
  })

  it("null si la tarjeta no existe o no se puede", () => {
    expect(cambiosAlPagarConTarjeta(camuzzi, "cuenta-mp", 1)).toBe(null)
    expect(cambiosAlPagarConTarjeta({ ...camuzzi, pagado: true }, "tarjeta-mp", 1)).toBe(null)
  })
})

describe("el gasto en el resumen del mes siguiente", () => {
  const pagado = { ...camuzzi, pagado: true, montoReal: 8000000, conTarjeta: "tarjeta-mp" }

  it("entra al resumen de enero si se pagó en diciembre", () => {
    expect(mesDelResumen("2026-12")).toBe("2027-01")
  })

  it("es un gasto suelto de la tarjeta, con el monto pagado y sin reparto", () => {
    expect(gastoEnElResumenSiguiente(pagado, "2026-12")).toEqual({
      origen: "manual",
      nombre: "camuzzi sauco (de diciembre)",
      categoria: "Servicios",
      moneda: "ARS",
      montoEstimado: 8000000,
      montoReal: 8000000,
      vence: 12,
      medioPago: "tarjeta-mp",
      pagado: false,
      pagaQuien: "yo",
    })
  })

  it("el nombre nunca pasa de 60 letras", () => {
    const largo = gastoEnElResumenSiguiente({ ...pagado, nombre: "x".repeat(60) }, "2026-12")
    expect(largo.nombre).toHaveLength(60)
    expect(largo.nombre.endsWith(" (de diciembre)")).toBe(true)
  })

  it("Preparar mes siguiente trae solo los pagados con tarjeta, con id fijo", () => {
    const resultado = gastosConTarjetaDelMesAnterior([pagado, camuzzi], "2027-01")
    expect(resultado).toHaveLength(1)
    expect(resultado[0].id).toBe(idEnElResumen(pagado))
    expect(resultado[0].id).toBe("con-tarjeta-abc")
    expect(resultado[0].nombre).toBe("camuzzi sauco (de diciembre)")
  })
})

describe("comprasConTarjetaDelMes", () => {
  const enPesos = (item, dolar) => (item.moneda === "USD" ? (dolar ? Math.round((item.montoReal * dolar) / 100) : null) : item.montoReal)
  const nafta = { id: "n", nombre: "nafta", moneda: "ARS", montoReal: 7000000, medioPago: "tarjeta-bbva", conTarjeta: "tarjeta-bbva" }
  const gas = { id: "g", nombre: "camuzzi", moneda: "ARS", montoReal: 8000000, medioPago: "cuenta-bbva", conTarjeta: "tarjeta-mp" }
  const libro = { id: "l", nombre: "libro", moneda: "USD", montoReal: 1000, medioPago: "tarjeta-mp", conTarjeta: "tarjeta-mp" }
  const otro = { id: "o", nombre: "luz", moneda: "ARS", montoReal: 1, medioPago: "tarjeta-mp" }

  it("las separa por tarjeta, en el orden de las tarjetas, con su total", () => {
    const grupos = comprasConTarjetaDelMes([gas, otro, nafta, libro], 150000, enPesos)
    expect(grupos.map((g) => [g.tarjeta, g.items.map((i) => i.id), g.total])).toEqual([
      ["tarjeta-bbva", ["n"], 7000000],
      ["tarjeta-mp", ["g", "l"], 8000000 + 1500000],
    ])
  })

  it("sin dólar del mes, los dólares van aparte", () => {
    const [mp] = comprasConTarjetaDelMes([libro], null, enPesos)
    expect(mp).toMatchObject({ total: 0, dolares: 1000 })
  })

  it("sin compras con tarjeta, no hay grupos", () => {
    expect(comprasConTarjetaDelMes([otro], 150000, enPesos)).toEqual([])
  })
})
