import { ChevronRight, Plus } from "lucide-react"
import { Link, Navigate, useParams } from "react-router"
import { EncabezadoMes } from "@/components/EncabezadoMes"
import { AvisoAguinaldo } from "@/components/mes/AvisoAguinaldo"
import { ListaVencimientos } from "@/components/mes/ListaVencimientos"
import { PrepararMes } from "@/components/mes/PrepararMes"
import { TotalesMes } from "@/components/mes/TotalesMes"
import { buttonVariants } from "@/components/ui/button"
import { useMes, useMesExiste } from "@/hooks/useMes"
import { direccionDelMes } from "@/lib/direcciones"
import { esMesValido, mesActual, mesSiguiente, nombreMes } from "@/lib/fechas"
import { perfilDe } from "@/lib/perfiles"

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

// Agregar un gasto suelto al mes (ej. un regalo compartido): abre su formulario
function BotonAgregarGasto({ mesId }) {
  return (
    <div className="mt-4">
      <Link to={`/mes/${mesId}/gasto/nuevo`} className={buttonVariants({ variant: "outline" })}>
        <Plus aria-hidden="true" />
        Agregar gasto
      </Link>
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
        <BotonAgregarGasto mesId={mesId} />
        <BotonPrepararSiguiente uid={usuario.uid} mesId={mesId} />
      </>
    )
  } else {
    contenido = (
      <>
        <TotalesMes items={items} dolarDelMes={mes.dolarTarjeta} />
        {perfilDe(usuario.uid).aldana && <AvisoAguinaldo uid={usuario.uid} mesId={mesId} items={items} />}
        <ListaVencimientos uid={usuario.uid} mesId={mesId} items={items} mes={mes} />
        <BotonAgregarGasto mesId={mesId} />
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
