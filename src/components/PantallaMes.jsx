import { ChevronLeft, ChevronRight } from "lucide-react"
import { Link, Navigate, useParams } from "react-router"
import { ListaVencimientos } from "@/components/mes/ListaVencimientos"
import { PrepararMes } from "@/components/mes/PrepararMes"
import { TotalesMes } from "@/components/mes/TotalesMes"
import { buttonVariants } from "@/components/ui/button"
import { useMes, useMesExiste } from "@/hooks/useMes"
import { esMesValido, mesActual, mesAnterior, mesSiguiente, nombreMes } from "@/lib/fechas"

// Cada mes tiene su dirección: el actual es "/" y los demás "/mes/2027-01"
function direccionDelMes(mes) {
  return mes === mesActual() ? "/" : `/mes/${mes}`
}

// Al pie de un mes ya armado: lleva a preparar el siguiente, solo si todavía no existe
function BotonPrepararSiguiente({ uid, mesId }) {
  const siguiente = mesSiguiente(mesId)
  const existe = useMesExiste(uid, siguiente)
  // Mientras carga (null) o si ya existe, no se muestra nada
  if (existe !== false) return null

  return (
    <div className="mt-6 flex justify-center">
      <Link to={direccionDelMes(siguiente)} className={buttonVariants()}>
        Preparar {nombreMes(siguiente)}
        <ChevronRight aria-hidden="true" />
      </Link>
    </div>
  )
}

// Título con flechas para ir al mes anterior y al siguiente.
// Son enlaces: cada mes tiene su dirección (/mes/2027-01), así funciona el "atrás" del celular.
function EncabezadoMes({ mesId }) {
  const hoy = mesActual()
  const claseFlecha = buttonVariants({ variant: "ghost", size: "icon" })

  return (
    <div className="flex items-center gap-1">
      <Link to={direccionDelMes(mesAnterior(mesId))} className={claseFlecha} aria-label={`Ir a ${nombreMes(mesAnterior(mesId))}`}>
        <ChevronLeft aria-hidden="true" />
      </Link>
      <h1 className="min-w-0 flex-1 text-center text-2xl font-semibold sm:flex-none">{nombreMes(mesId)}</h1>
      <Link to={direccionDelMes(mesSiguiente(mesId))} className={claseFlecha} aria-label={`Ir a ${nombreMes(mesSiguiente(mesId))}`}>
        <ChevronRight aria-hidden="true" />
      </Link>
      {mesId !== hoy && (
        <Link to="/" className="ml-2 hidden text-sm text-primary underline underline-offset-4 sm:inline">
          Volver a {nombreMes(hoy)}
        </Link>
      )}
    </div>
  )
}

// "/" muestra el mes actual; "/mes/2027-01" muestra ese mes
export function PantallaMes({ usuario }) {
  const { mesId: mesDeLaDireccion } = useParams()
  const mesId = mesDeLaDireccion ?? mesActual()
  const { mes, items, cargando, error } = useMes(usuario.uid, esMesValido(mesId) ? mesId : mesActual())

  // Una dirección como /mes/cualquiercosa vuelve al mes actual
  if (!esMesValido(mesId)) return <Navigate to="/" replace />

  let contenido
  if (cargando) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
  } else if (error) {
    contenido = (
      <p role="alert" className="mt-6 text-sm text-destructive">
        {error}
      </p>
    )
  } else if (!mes) {
    // key: al cambiar de mes, el preparador arranca de cero (todo tildado, sin quedar en "Creando…")
    contenido = <PrepararMes key={mesId} uid={usuario.uid} mesId={mesId} />
  } else if (items.length === 0) {
    contenido = (
      <>
        <p className="mt-6 text-sm text-muted-foreground">Este mes no tiene gastos.</p>
        <BotonPrepararSiguiente uid={usuario.uid} mesId={mesId} />
      </>
    )
  } else {
    contenido = (
      <>
        <TotalesMes items={items} dolarDelMes={mes.dolarTarjeta} />
        <ListaVencimientos uid={usuario.uid} mesId={mesId} items={items} mes={mes} />
        <BotonPrepararSiguiente uid={usuario.uid} mesId={mesId} />
      </>
    )
  }

  return (
    <div>
      <EncabezadoMes mesId={mesId} />
      {contenido}
    </div>
  )
}
