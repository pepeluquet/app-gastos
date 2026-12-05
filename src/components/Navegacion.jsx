import { CalendarDays, Repeat } from "lucide-react"
import { NavLink } from "react-router"
import { cn } from "@/lib/utils"

const SECCIONES = [
  { ruta: "/", nombre: "Mes", Icono: CalendarDays },
  { ruta: "/fijos", nombre: "Gastos fijos", Icono: Repeat },
]

function claseDelEnlace({ isActive }) {
  return cn(
    "flex flex-1 flex-col items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
    "md:flex-none md:flex-row md:gap-3 md:text-sm",
    isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
  )
}

// En el celular es una barra fija abajo (cómoda para el pulgar);
// desde pantallas medianas (md) pasa a ser un menú lateral.
export function Navegacion() {
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 flex gap-1 border-t bg-card p-2 md:static md:w-56 md:flex-col md:border-t-0 md:border-r md:bg-transparent md:p-3"
    >
      {SECCIONES.map(({ ruta, nombre, Icono }) => (
        // "end" en "/" hace que Mes solo se marque en la portada y no en todas las rutas.
        // Gastos fijos va sin "end", así sigue marcado en /fijos/nuevo y /fijos/:id
        <NavLink key={ruta} to={ruta} end={ruta === "/"} className={claseDelEnlace}>
          <Icono className="size-5" aria-hidden="true" />
          {nombre}
        </NavLink>
      ))}
    </nav>
  )
}
