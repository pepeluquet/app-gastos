import { CalendarDays, ChartColumnStacked, CreditCard, Repeat, TrendingUp, Users } from "lucide-react"
import { NavLink, useLocation } from "react-router"
import { tieneSeccion } from "@/lib/perfiles"
import { cn } from "@/lib/utils"

// "tambienEn": otras direcciones donde la sección tiene que quedar marcada.
// "corto": el nombre en la barra de abajo del celular, donde 6 secciones no entran con el nombre completo.
// Mes se ve en "/" (el mes actual) y en "/mes/2027-01" (otro mes).
// "seccion": el nombre en el perfil (perfiles.js); cada cuenta ve solo las de su perfil.
const SECCIONES = [
  { seccion: "mes", ruta: "/", nombre: "Mes", Icono: CalendarDays, tambienEn: "/mes/" },
  { seccion: "fijos", ruta: "/fijos", nombre: "Gastos fijos", corto: "Fijos", Icono: Repeat },
  { seccion: "cuotas", ruta: "/cuotas", nombre: "Cuotas", Icono: CreditCard },
  { seccion: "resumenes", ruta: "/resumenes", nombre: "Resúmenes", Icono: Users },
  { seccion: "anual", ruta: "/anual", nombre: "Anual", Icono: ChartColumnStacked },
  { seccion: "inversiones", ruta: "/inversiones", nombre: "Inversiones", corto: "Fondos", Icono: TrendingUp },
]

function claseDelEnlace(estaActiva) {
  return cn(
    "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-0.5 py-2 text-[11px] font-medium transition-colors",
    "md:flex-none md:flex-row md:gap-3 md:px-3 md:text-sm",
    estaActiva ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
  )
}

// En el celular es una barra fija abajo (cómoda para el pulgar);
// desde pantallas medianas (md) pasa a ser un menú lateral.
export function Navegacion({ perfil }) {
  const { pathname } = useLocation()

  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 flex gap-1 border-t bg-card p-2 md:static md:w-56 md:flex-col md:border-t-0 md:border-r md:bg-transparent md:p-3"
    >
      {SECCIONES.filter(({ seccion }) => tieneSeccion(perfil, seccion)).map(({ ruta, nombre, corto, Icono, tambienEn }) => (
        // "end" en "/" hace que Mes no se marque en todas las rutas (todas empiezan con "/").
        // Las demás van sin "end", así siguen marcadas en /fijos/nuevo, /cuotas/:id, etc.
        <NavLink
          key={ruta}
          to={ruta}
          end={ruta === "/"}
          aria-label={corto ? nombre : undefined}
          className={({ isActive }) => claseDelEnlace(isActive || (tambienEn && pathname.startsWith(tambienEn)))}
        >
          <Icono className="size-5 shrink-0" aria-hidden="true" />
          {corto ? (
            <>
              <span className="md:hidden">{corto}</span>
              <span className="hidden md:inline">{nombre}</span>
            </>
          ) : (
            nombre
          )}
        </NavLink>
      ))}
    </nav>
  )
}
