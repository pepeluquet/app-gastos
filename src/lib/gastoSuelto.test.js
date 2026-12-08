import { describe, expect, it } from "vitest"
import { deudaDelItem, resumenConPersona } from "./repartos"
import { esGastoSuelto, FORMULARIO_SUELTO_VACIO, itemAFormulario, prepararGastoSuelto } from "./gastoSuelto"

// Un regalo de $ 110.000 compartido a medias con Mauri
const regalo = {
  ...FORMULARIO_SUELTO_VACIO,
  nombre: "Regalo Mora",
  categoria: "Personal",
  monto: "110.000",
  diaVencimiento: "15",
  medioPago: "cuenta-mp",
  repartoPersona: "mauri",
  repartoTipo: "porcentaje",
  repartoValor: "50",
}

describe("prepararGastoSuelto", () => {
  it("arma un gasto del mes con el monto real y ya pagado", () => {
    expect(prepararGastoSuelto(regalo)).toEqual({
      item: {
        origen: "manual",
        nombre: "Regalo Mora",
        categoria: "Personal",
        moneda: "ARS",
        montoEstimado: 11000000,
        montoReal: 11000000,
        vence: 15,
        medioPago: "cuenta-mp",
        pagado: true,
        pagaQuien: "yo",
        reparto: { persona: "mauri", porcentaje: 50 },
      },
      errores: {},
    })
  })

  it("se puede cargar sin pagar todavía (queda Pendiente)", () => {
    expect(prepararGastoSuelto({ ...regalo, pagado: false }).item.pagado).toBe(false)
  })

  it("con tarjeta, para el resumen de este mes, no queda pagado: se paga con el resumen", () => {
    const { item } = prepararGastoSuelto({ ...regalo, medioPago: "tarjeta-bbva", resumen: "este" })
    expect(item.pagado).toBe(false)
    expect(item.conTarjeta).toBeUndefined()
  })

  it("con tarjeta, lo normal es el resumen del mes que viene: queda hecha con conTarjeta", () => {
    const { item } = prepararGastoSuelto({ ...regalo, medioPago: "tarjeta-bbva" })
    expect(item).toMatchObject({ medioPago: "tarjeta-bbva", conTarjeta: "tarjeta-bbva", pagado: true })
  })

  it("si lo paga otra persona, no entra en mis resúmenes", () => {
    const { item } = prepararGastoSuelto({ ...regalo, medioPago: "tarjeta-bbva", pagaQuien: "mauri" })
    expect(item.conTarjeta).toBeUndefined()
  })

  it("un gasto de cuenta pagado con tarjeta lo sigue estando al editarlo", () => {
    const guardado = { origen: "manual", nombre: "gas", categoria: "Servicios", moneda: "ARS", montoEstimado: 100000,
      montoReal: 100000, vence: 12, medioPago: "cuenta-bbva", pagado: true, pagaQuien: "yo", conTarjeta: "tarjeta-mp" }
    const formulario = itemAFormulario(guardado)
    expect(formulario.conTarjeta).toBe("tarjeta-mp")
    expect(prepararGastoSuelto(formulario).item).toMatchObject({ conTarjeta: "tarjeta-mp", pagado: true, medioPago: "cuenta-bbva" })
  })

  it("al editar, una compra con tarjeta recuerda a qué resumen va", () => {
    const base = { origen: "manual", nombre: "nafta", categoria: "Auto", moneda: "ARS", montoEstimado: 100000,
      montoReal: 100000, vence: 7, medioPago: "tarjeta-bbva", pagaQuien: "yo" }
    expect(itemAFormulario({ ...base, pagado: true, conTarjeta: "tarjeta-bbva" }).resumen).toBe("siguiente")
    expect(itemAFormulario({ ...base, pagado: false }).resumen).toBe("este")
  })

  it("con datos mal cargados devuelve los errores", () => {
    const { item, errores } = prepararGastoSuelto({ ...regalo, nombre: "", monto: "abc" })
    expect(item).toBeNull()
    expect(Object.keys(errores)).toEqual(expect.arrayContaining(["nombre", "monto"]))
  })
})

describe("los regalos con Mauri en su resumen", () => {
  it("si lo pagué yo, Mauri me debe la mitad (se suma a lo que le cobro)", () => {
    const { item } = prepararGastoSuelto(regalo)
    expect(deudaDelItem(item, null)).toEqual({ persona: "mauri", meDebe: 5500000 })
  })

  it("si lo pagó Mauri, le debo la mitad (se resta de lo que le cobro)", () => {
    const { item } = prepararGastoSuelto({ ...regalo, pagaQuien: "mauri" })
    const resumen = resumenConPersona({
      items: [item],
      persona: "mauri",
      dolarDelMes: null,
      cobros: [{ nombre: "Alquiler Sauco", persona: "mauri", monto: 50000000 }],
    })
    expect(resumen.saldo).toBe(50000000 - 5500000)
  })
})

describe("itemAFormulario", () => {
  it("vuelve a los textos del formulario, con el monto real si cambió", () => {
    const { item } = prepararGastoSuelto(regalo)
    const formulario = itemAFormulario({ ...item, montoReal: 12000000, pagado: false })
    expect(formulario).toMatchObject({
      nombre: "Regalo Mora",
      monto: "120.000",
      diaVencimiento: "15",
      medioPago: "cuenta-mp",
      repartoPersona: "mauri",
      repartoValor: "50",
      pagado: false,
    })
  })
})

describe("esGastoSuelto", () => {
  it("solo los agregados a mano", () => {
    expect(esGastoSuelto({ origen: "manual" })).toBe(true)
    expect(esGastoSuelto({ origen: "plantilla" })).toBe(false)
    expect(esGastoSuelto({ origen: "compra" })).toBe(false)
  })
})
