import { cn } from "@/lib/utils"

// Colores acordados en el diseño: Estimado gris, Pendiente ámbar, Pagado verde
const ESTADOS = {
  estimado: { texto: "Estimado", clases: "bg-muted text-muted-foreground" },
  pendiente: { texto: "Pendiente", clases: "bg-amber-100 text-amber-800" },
  pagado: { texto: "Pagado", clases: "bg-primary/10 text-primary" },
}

// chico: para los renglones compactos de la lista del mes (entra en una línea de letra chica)
export function EstadoChip({ estado, chico = false, className }) {
  const { texto, clases } = ESTADOS[estado]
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
