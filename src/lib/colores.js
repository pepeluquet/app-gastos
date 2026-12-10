import { colorDeCategoria } from "@/lib/coloresCategorias"
import { repartoSugerido } from "@/lib/repartoFormulario"

// Colores con significado: cada color dice algo (de quién es, de qué categoría), no es adorno.
// Los fondos suaves son el color fuerte mezclado con mucho blanco, así la letra común se lee encima.

// Contraste entre dos colores según WCAG (pautas de accesibilidad web): de 1 (iguales) a 21
// (negro y blanco). Para letra se pide 4.5 o más; para franjas y marcas, 3 o más.
function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255
    return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contraste(hex1, hex2) {
  const [clara, oscura] = [luminancia(hex1), luminancia(hex2)].sort((a, b) => b - a)
  return (clara + 0.05) / (oscura + 0.05)
}

// cuanto: 1 deja el color igual, 0 da blanco, 0.18 da un tono suave del mismo color
export function mezclarConBlanco(hex, cuanto) {
  const canales = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16)
    return Math.round(255 - (255 - canal) * cuanto)
  })
  return "#" + canales.map((canal) => canal.toString(16).padStart(2, "0")).join("")
}

// El mismo color de la categoría que en el gráfico anual, pero suave, para usarlo de fondo
export function fondoDeCategoria(categoria) {
  return mezclarConBlanco(colorDeCategoria(categoria), 0.18)
}

// fuerte: para la franja de costado; suave: para el fondo de los títulos
const COLOR_DE_PERSONA = {
  ina: "#e11d48", // frambuesa
  mauri: "#7c3aed", // violeta
}

export function colorDePersona(persona) {
  const fuerte = COLOR_DE_PERSONA[persona]
  if (!fuerte) return null
  return { fuerte, suave: mezclarConBlanco(fuerte, 0.1) }
}

// Estados de un gasto, acordados en el diseño: Estimado gris, Pendiente ámbar, Pagado verde.
// Los usan el cartel del estado y el cuadradito del día en la lista del mes.
const CLASES_DE_ESTADO = {
  estimado: "bg-muted text-muted-foreground",
  pendiente: "bg-amber-100 text-amber-800",
  pagado: "bg-primary/10 text-primary",
}

export function clasesDeEstado(estado) {
  return CLASES_DE_ESTADO[estado] ?? CLASES_DE_ESTADO.estimado
}

// Cada casa lleva el color de la persona con quien se comparte (Sauco → Mauri, Duraznillo → Ina),
// así en Resúmenes se ve de un vistazo qué va con quién
export function colorDeCasa(casa) {
  const persona = repartoSugerido(casa)?.persona
  return persona ? colorDePersona(persona) : null
}
