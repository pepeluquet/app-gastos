import { cn } from "@/lib/utils"

// Colores acordados en el diseño: Estimado gris, Pendiente ámbar, Pagado verde
const ESTADOS = {
  estimado: { texto: "Estimado", clases: "bg-muted text-muted-foreground" },
  pendiente: { texto: "Pendiente", clases: "bg-amber-100 text-amber-800" },
  pagado: { texto: "Pagado", clases: "bg-primary/10 text-primary" },
}

export function EstadoChip({ estado, className }) {
  const { texto, clases } = ESTADOS[estado]
  return (
    <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", clases, className)}>
      {texto}
    </span>
  )
}
