import { CalendarDays, ChartColumnStacked, CreditCard, Repeat, Users } from "lucide-react"
import { NavLink, useLocation } from "react-router"
import { cn } from "@/lib/utils"

// "tambienEn": otras direcciones donde la sección tiene que quedar marcada.
// Mes se ve en "/" (el mes actual) y en "/mes/2027-01" (otro mes).
const SECCIONES = [
  { ruta: "/", nombre: "Mes", Icono: CalendarDays, tambienEn: "/mes/" },
  { ruta: "/fijos", nombre: "Gastos fijos", Icono: Repeat },
  { ruta: "/cuotas", nombre: "Cuotas", Icono: CreditCard },
  { ruta: "/resumenes", nombre: "Resúmenes", Icono: Users },
  { ruta: "/anual", nombre: "Anual", Icono: ChartColumnStacked },
]

function claseDelEnlace(estaActiva) {
  return cn(
    "flex flex-1 flex-col items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
    "md:flex-none md:flex-row md:gap-3 md:text-sm",
    estaActiva ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
  )
}

// En el celular es una barra fija abajo (cómoda para el pulgar);
// desde pantallas medianas (md) pasa a ser un menú lateral.
export function Navegacion() {
  const { pathname } = useLocation()

  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 flex gap-1 border-t bg-card p-2 md:static md:w-56 md:flex-col md:border-t-0 md:border-r md:bg-transparent md:p-3"
    >
      {SECCIONES.map(({ ruta, nombre, Icono, tambienEn }) => (
        // "end" en "/" hace que Mes no se marque en todas las rutas (todas empiezan con "/").
        // Las demás van sin "end", así siguen marcadas en /fijos/nuevo, /cuotas/:id, etc.
        <NavLink
          key={ruta}
          to={ruta}
          end={ruta === "/"}
          className={({ isActive }) => claseDelEnlace(isActive || (tambienEn && pathname.startsWith(tambienEn)))}
        >
          <Icono className="size-5" aria-hidden="true" />
          {nombre}
        </NavLink>
      ))}
    </nav>
  )
}
