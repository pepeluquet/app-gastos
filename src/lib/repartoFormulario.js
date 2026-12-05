import { centavosATexto, textoACentavos } from "@/lib/dinero"

// Las personas y casas, y cómo se cargan casa, quién paga y reparto en los formularios.
// Los cálculos con esos datos están en repartos.js.

export const PERSONAS = [
  { id: "yo", nombre: "Yo" },
  { id: "ina", nombre: "Ina" },
  { id: "mauri", nombre: "Mauri" },
]

export const CASAS = [
  { id: "sauco", nombre: "Sauco" },
  { id: "duraznillo", nombre: "Duraznillo" },
]

// Lo que se propone al elegir la casa: Sauco lo paga todo Mauri, Duraznillo es mitad con Ina
export function repartoSugerido(casa) {
  if (casa === "sauco") return { persona: "mauri", porcentaje: 100 }
  if (casa === "duraznillo") return { persona: "ina", porcentaje: 50 }
  return null
}

// ---- Formulario: casa, quién paga y reparto ----
// Lo usan el formulario de gasto fijo (todo) y el de compras en cuotas (solo el reparto:
// con tarjeta siempre pago yo, y una compra no es de una casa).
// Los campos del formulario son texto:
//   casa: "" | "sauco" | "duraznillo";  pagaQuien: "yo" | "ina" | "mauri";
//   repartoPersona: "" (no se reparte) | "ina" | "mauri";
//   repartoTipo: "porcentaje" | "monto";  repartoValor: "50" o "15.000".

export const FORMULARIO_REPARTO_VACIO = {
  casa: "",
  pagaQuien: "yo",
  repartoPersona: "",
  repartoTipo: "porcentaje",
  repartoValor: "",
}

export function nombrePersona(id) {
  return PERSONAS.find((persona) => persona.id === id)?.nombre ?? id
}

export function nombreCasa(id) {
  return CASAS.find((casa) => casa.id === id)?.nombre ?? id
}

// Los campos del formulario que cambian al elegir una casa (Sauco → 100 % Mauri, etc.).
// Sin casa no cambia nada: null.
export function repartoSugeridoParaFormulario(casa) {
  const sugerido = repartoSugerido(casa)
  if (!sugerido) return null
  return { repartoPersona: sugerido.persona, repartoTipo: "porcentaje", repartoValor: String(sugerido.porcentaje) }
}

// Lo inverso de prepararReparto: un gasto o compra guardado → campos del formulario
export function repartoAFormulario(guardado) {
  const { reparto } = guardado
  return {
    casa: guardado.casa ?? "",
    pagaQuien: guardado.pagaQuien ?? "yo",
    repartoPersona: reparto?.persona ?? "",
    repartoTipo: reparto?.monto !== undefined ? "monto" : "porcentaje",
    repartoValor: !reparto ? "" : reparto.monto !== undefined ? centavosATexto(reparto.monto) : String(reparto.porcentaje),
  }
}

// Valida los campos y devuelve { datos, errores }, para sumar a prepararGastoFijo o prepararCompra.
// datos trae solo lo que corresponde guardar: { casa?, pagaQuien, reparto? }
// (con soloReparto: { reparto? }). Lo que no va, no aparece: al editar hay que borrarlo.
export function prepararReparto(formulario, { soloReparto = false } = {}) {
  const casa = formulario.casa ?? ""
  const pagaQuien = soloReparto ? "yo" : (formulario.pagaQuien ?? "yo")
  const persona = formulario.repartoPersona ?? ""
  const tipo = formulario.repartoTipo ?? "porcentaje"
  const valorTexto = String(formulario.repartoValor ?? "").trim()

  const errores = {}
  if (!soloReparto && casa !== "" && !CASAS.some((c) => c.id === casa)) errores.casa = "Elegí una casa de la lista."
  if (!PERSONAS.some((p) => p.id === pagaQuien)) errores.pagaQuien = "Elegí quién lo paga."

  let reparto
  if (persona !== "") {
    if (!PERSONAS.some((p) => p.id === persona && p.id !== "yo")) {
      errores.repartoPersona = "Elegí con quién se reparte."
    } else if (pagaQuien !== "yo" && pagaQuien !== persona) {
      // Un gasto que paga una persona y se reparte con otra no entra en ninguna cuenta (ver deudaDelItem)
      errores.repartoPersona = `Si lo paga ${nombrePersona(pagaQuien)}, el reparto tiene que ser con ${nombrePersona(pagaQuien)}.`
    }
    if (tipo === "monto") {
      const monto = textoACentavos(valorTexto)
      if (monto === null || monto <= 0) errores.repartoValor = "Escribí cuánto le toca, por ejemplo 15.000."
      else reparto = { persona, monto }
    } else {
      const porcentaje = /^\d+$/.test(valorTexto) ? Number(valorTexto) : NaN
      if (!(porcentaje >= 1 && porcentaje <= 100)) errores.repartoValor = "El porcentaje va de 1 a 100, sin decimales."
      else reparto = { persona, porcentaje }
    }
  }

  if (Object.keys(errores).length > 0) return { datos: null, errores }
  const datos = {}
  if (!soloReparto) {
    if (casa) datos.casa = casa
    datos.pagaQuien = pagaQuien
  }
  if (reparto) datos.reparto = reparto
  return { datos, errores: {} }
}

// Texto corto para las listas: "Sauco · 100 % a Mauri", "Paga Ina · $ 15.000 a Ina"
export function describirReparto(guardado, formatearMonto) {
  const partes = []
  if (guardado.casa) partes.push(nombreCasa(guardado.casa))
  if (guardado.pagaQuien && guardado.pagaQuien !== "yo") partes.push(`Paga ${nombrePersona(guardado.pagaQuien)}`)
  const { reparto } = guardado
  if (reparto) {
    const cuanto = reparto.monto !== undefined ? formatearMonto(reparto.monto) : `${reparto.porcentaje} %`
    partes.push(`${cuanto} a ${nombrePersona(reparto.persona)}`)
  }
  return partes.join(" · ")
}
