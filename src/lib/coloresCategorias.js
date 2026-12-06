import { CATEGORIAS } from "@/lib/gastoFijo"

// Un color fijo por categoría, para el gráfico anual. El color sigue a la categoría (no a su
// posición): Auto es siempre violeta, aunque un año no haya gastos de Servicios.
// Paleta sin azul (regla de la app), validada para daltonismo con el validador de paletas:
// los vecinos en la barra se distinguen (ΔE ≥ 12,6 con daltonismo, ≥ 17,2 con visión normal).
// Cuatro (aqua, naranja, rosa, amarillo) tienen poco contraste con el fondo blanco: por eso el
// gráfico lleva leyenda, detalle con nombres y una tabla con los números.
const PALETA = [
  "#008a17", // Servicios: verde
  "#00b894", // Casa: aqua
  "#f47230", // Suscripciones: naranja
  "#6a4ce2", // Auto: violeta
  "#ee7fac", // Tarjetas: rosa
  "#f2a600", // Personal: amarillo
  "#ec4647", // Otros: rojo
]

const GRIS = "#8a8a8a" // una categoría que no está en la lista

export function colorDeCategoria(categoria) {
  const indice = CATEGORIAS.indexOf(categoria)
  return indice === -1 ? GRIS : PALETA[indice]
}
