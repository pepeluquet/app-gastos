import { clasesDeEstado } from "@/lib/colores"
import { cn } from "@/lib/utils"

// Los colores de cada estado están en lib/colores.js, compartidos con el cuadradito del día
const TEXTOS = { estimado: "Estimado", pendiente: "Pendiente", pagado: "Pagado" }

// chico: para los renglones compactos de la lista del mes (entra en una línea de letra chica)
export function EstadoChip({ estado, chico = false, className }) {
  const texto = TEXTOS[estado]
  const clases = clasesDeEstado(estado)
  return (
    <span
      className={cn(
        "inline-block rounded-full font-medium whitespace-nowrap",
        chico ? "px-1.5 text-[11px] leading-4" : "px-2 py-0.5 text-xs",
        clases,
        className
      )}
    >
      {texto}
    </span>
  )
}
