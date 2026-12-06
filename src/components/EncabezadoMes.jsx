import { ChevronLeft, ChevronRight } from "lucide-react"
import { Link } from "react-router"
import { buttonVariants } from "@/components/ui/button"
import { direccionDelMes } from "@/lib/direcciones"
import { mesActual, mesAnterior, mesSiguiente, nombreMes } from "@/lib/fechas"

// Título con flechas para ir al mes anterior y al siguiente.
// Son enlaces: cada mes tiene su dirección, así funciona el "atrás" del celular.
// "direccion" dice a qué pantalla llevan (la del mes o la de resúmenes).
export function EncabezadoMes({ mesId, direccion = direccionDelMes, titulo }) {
  const hoy = mesActual()
  const claseFlecha = buttonVariants({ variant: "ghost", size: "icon" })

  return (
    <div className="flex items-center gap-1">
      <Link to={direccion(mesAnterior(mesId))} className={claseFlecha} aria-label={`Ir a ${nombreMes(mesAnterior(mesId))}`}>
        <ChevronLeft aria-hidden="true" />
      </Link>
      <h1 className="min-w-0 flex-1 text-center text-2xl font-semibold sm:flex-none">
        {/* El espacio hace que un lector de pantalla diga "Resúmenes Enero 2027" y no todo junto */}
        {titulo && <span className="block text-sm font-normal text-muted-foreground">{titulo} </span>}
        {nombreMes(mesId)}
      </h1>
      <Link to={direccion(mesSiguiente(mesId))} className={claseFlecha} aria-label={`Ir a ${nombreMes(mesSiguiente(mesId))}`}>
        <ChevronRight aria-hidden="true" />
      </Link>
      {mesId !== hoy && (
        <Link to={direccion(hoy)} className="ml-2 hidden text-sm text-primary underline underline-offset-4 sm:inline">
          Volver a {nombreMes(hoy)}
        </Link>
      )}
    </div>
  )
}
