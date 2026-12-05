import { centavosATexto, textoACentavos } from "@/lib/dinero"
import { PERSONAS } from "@/lib/repartoFormulario"

// Cobros fijos: plata que me pagan todos los meses, ej. el alquiler de Sauco que paga Mauri.
// Se guardan en pesos: { nombre, persona ("ina" | "mauri"), monto (centavos), activo }.
// Al preparar un mes, los activos se copian al mes (mes.cobros) sin el id ni activo.

const LARGO_MAXIMO_NOMBRE = 60

// Personas a las que se les puede cobrar (todas menos yo)
export const PERSONAS_A_COBRAR = PERSONAS.filter((persona) => persona.id !== "yo")

export const FORMULARIO_COBRO_VACIO = { nombre: "", persona: "mauri", monto: "" }

// Textos del formulario → { cobro, errores }, como prepararGastoFijo
export function prepararCobroFijo(formulario) {
  const nombre = String(formulario.nombre ?? "").trim()
  const monto = textoACentavos(formulario.monto)
  const errores = {}
  if (!nombre) errores.nombre = "Escribí qué se cobra, por ejemplo Alquiler Sauco."
  else if (nombre.length > LARGO_MAXIMO_NOMBRE) errores.nombre = `Puede tener hasta ${LARGO_MAXIMO_NOMBRE} letras.`
  if (!PERSONAS_A_COBRAR.some((persona) => persona.id === formulario.persona)) errores.persona = "Elegí a quién se le cobra."
  if (monto === null) errores.monto = "Escribí el monto, por ejemplo 500.000."
  else if (monto <= 0) errores.monto = "El monto tiene que ser mayor a cero."

  if (Object.keys(errores).length > 0) return { cobro: null, errores }
  // "activo" no va acá: se pone al crear (igual que en gastos fijos)
  return { cobro: { nombre, persona: formulario.persona, monto }, errores: {} }
}

export function cobroAFormulario(cobro) {
  return { nombre: cobro.nombre, persona: cobro.persona, monto: centavosATexto(cobro.monto) }
}

// Revisa un cobro leído de Firestore (de cobrosFijos o de la lista mes.cobros, que las reglas
// no pueden revisar uno por uno) antes de mostrarlo o sumarlo
export function esCobroMostrable(cobro) {
  return (
    cobro !== null &&
    typeof cobro === "object" &&
    typeof cobro.nombre === "string" &&
    cobro.nombre.length > 0 &&
    PERSONAS_A_COBRAR.some((persona) => persona.id === cobro.persona) &&
    Number.isInteger(cobro.monto) &&
    cobro.monto > 0
  )
}

// Los cobros guardados en un mes, sin los mal armados (lista vacía si no tiene)
export function cobrosDelMes(mes) {
  return Array.isArray(mes?.cobros) ? mes.cobros.filter(esCobroMostrable) : []
}
