import { fondoDeCategoria } from "@/lib/colores"

// La categoría con un fondo suave de su color (el mismo que en el gráfico anual).
// La letra es la común: el test de colores.js comprueba que se lea bien sobre cada fondo.
export function PastillaCategoria({ categoria }) {
  return (
    <span
      className="inline-block rounded px-1.5 text-xs leading-5 whitespace-nowrap text-foreground"
      style={{ backgroundColor: fondoDeCategoria(categoria) }}
    >
      {categoria}
    </span>
  )
}
