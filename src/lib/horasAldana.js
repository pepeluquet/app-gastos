import { centavosATexto, textoACentavos } from "@/lib/dinero"

// Lo que se le paga a Aldana por mes: horas trabajadas × valor de la hora.
// Como en la planilla: se completa el valor hora y, a fin de mes, las horas; la app calcula el monto.
// El valor hora vive en la configuración (cambia solo cuando se le aumenta) y cada pago guarda
// las horas y el valor hora que usó, así el historial no cambia si después se actualiza.

// Un mes tiene como mucho 31 días × 24 horas
export const HORAS_MAXIMAS = 744

// Las horas se escriben como un monto: "24", "24,5" o "24,25". Por dentro se cuentan en
// centésimos de hora (24,5 → 2450), enteros como los centavos, así la cuenta es exacta.
function textoACentesimos(texto) {
  return textoACentavos(String(texto ?? "").trim())
}

// 24.5 → "24,5"; 24 → "24". Para mostrar y para rellenar el formulario.
export function horasATexto(horas) {
  return String(horas).replace(".", ",")
}

// Monto en centavos: centésimos de hora × valor hora en centavos / 100, redondeado al centavo.
export function montoPorHoras(centesimos, valorHora) {
  return Math.round((centesimos * valorHora) / 100)
}

// Lo que escribió el usuario → { calculo, errores }.
// calculo: { horas (24.5), valorHora (centavos), monto (centavos) }; null si hay errores.
export function prepararHorasAldana({ valorHora, horas }) {
  const valorEnCentavos = textoACentavos(String(valorHora ?? "").trim())
  const centesimos = textoACentesimos(horas)
  const errores = {}

  if (valorEnCentavos === null) errores.valorHora = "Escribí el valor de la hora, por ejemplo 13.500."
  else if (valorEnCentavos <= 0) errores.valorHora = "El valor de la hora tiene que ser mayor a cero."

  if (centesimos === null) errores.horas = "Escribí las horas, por ejemplo 24 o 24,5."
  else if (centesimos <= 0) errores.horas = "Las horas tienen que ser más que cero."
  else if (centesimos > HORAS_MAXIMAS * 100) errores.horas = `Un mes tiene como mucho ${HORAS_MAXIMAS} horas.`

  if (Object.keys(errores).length > 0) return { calculo: null, errores }
  return {
    calculo: {
      horas: centesimos / 100,
      valorHora: valorEnCentavos,
      monto: montoPorHoras(centesimos, valorEnCentavos),
    },
    errores: {},
  }
}

// Cómo arranca el formulario: lo que ya tenía el pago (si se calculó antes) o el valor hora
// de la configuración, y las horas vacías.
export function formularioHorasInicial(item, valorHoraConfig) {
  const valorHora = item.valorHora ?? valorHoraConfig
  return {
    valorHora: Number.isInteger(valorHora) ? centavosATexto(valorHora) : "",
    horas: typeof item.horas === "number" ? horasATexto(item.horas) : "",
  }
}

// Lo que se guarda en el pago del mes al usar el cálculo
export function cambiosAlUsarHoras(calculo) {
  return { montoReal: calculo.monto, horas: calculo.horas, valorHora: calculo.valorHora }
}
