import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, useParams } from "react-router"
import { ListaVencimientos } from "@/components/mes/ListaVencimientos"
import { TotalesMes } from "@/components/mes/TotalesMes"
import { Button, buttonVariants } from "@/components/ui/button"
import { useConfig } from "@/hooks/useConfig"
import { useGastosFijos } from "@/hooks/useGastosFijos"
import { armarYGuardarMes, MesYaArmadoError, useMes } from "@/hooks/useMes"
import { formatearPesos } from "@/lib/dinero"
import { esMesValido, mesActual, mesAnterior, mesSiguiente, nombreMes } from "@/lib/fechas"

// Cuando el mes todavía no existe: explica qué se va a copiar y ofrece armarlo
function ArmarMes({ uid, mesId }) {
  const { gastos, cargando: cargandoFijos } = useGastosFijos(uid)
  const { config, cargando: cargandoConfig } = useConfig(uid)
  const [armando, setArmando] = useState(false)
  const [error, setError] = useState(null)

  if (cargandoFijos || cargandoConfig) return <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>

  const activos = gastos.filter((gasto) => gasto.activo)
  const dolarTarjeta = config?.dolarTarjeta ?? null
  const hayDolares = activos.some((gasto) => gasto.moneda === "USD")

  async function armar() {
    setArmando(true)
    setError(null)
    try {
      await armarYGuardarMes(uid, mesId, { gastosFijos: gastos, dolarTarjeta })
      // No hace falta hacer nada más: useMes está escuchando y muestra el mes apenas se guarda
    } catch (errorAlArmar) {
      // Si ya estaba armado (por ejemplo, desde el celular), useMes lo va a mostrar solo
      if (!(errorAlArmar instanceof MesYaArmadoError)) {
        console.error("armarYGuardarMes:", errorAlArmar)
        setError("No se pudo armar el mes. Revisá tu conexión y probá de nuevo.")
      }
      setArmando(false)
    }
  }

  return (
    <section className="mt-6 rounded-lg border bg-card p-6">
      <p className="font-medium">{nombreMes(mesId)} todavía no está armado</p>

      {activos.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">
          Para armarlo, primero cargá tus{" "}
          <Link to="/fijos" className="text-primary underline underline-offset-4">
            gastos fijos
          </Link>
          .
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            Se van a copiar {activos.length === 1 ? "1 gasto fijo activo" : `${activos.length} gastos fijos activos`}{" "}
            como Estimado
            {dolarTarjeta !== null && (
              <>
                , con el dólar de tarjeta a <span className="whitespace-nowrap">{formatearPesos(dolarTarjeta)}</span>
              </>
            )}
            .
          </p>
          {hayDolares && dolarTarjeta === null && (
            <p className="mt-2 text-sm text-amber-700">
              Todavía no cargaste el dólar de tarjeta: los gastos en dólares no se van a poder pasar a pesos.{" "}
              <Link to="/fijos" className="underline underline-offset-4">
                Cargarlo
              </Link>
            </p>
          )}
          <Button className="mt-4" onClick={armar} disabled={armando}>
            {armando ? "Armando…" : `Armar ${nombreMes(mesId)}`}
          </Button>
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  )
}

// Título con flechas para ir al mes anterior y al siguiente.
// Son enlaces: cada mes tiene su dirección (/mes/2027-01), así funciona el "atrás" del celular.
function EncabezadoMes({ mesId }) {
  const hoy = mesActual()
  const direccion = (mes) => (mes === hoy ? "/" : `/mes/${mes}`)
  const claseFlecha = buttonVariants({ variant: "ghost", size: "icon" })

  return (
    <div className="flex items-center gap-1">
      <Link to={direccion(mesAnterior(mesId))} className={claseFlecha} aria-label={`Ir a ${nombreMes(mesAnterior(mesId))}`}>
        <ChevronLeft aria-hidden="true" />
      </Link>
      <h1 className="min-w-0 flex-1 text-center text-2xl font-semibold sm:flex-none">{nombreMes(mesId)}</h1>
      <Link to={direccion(mesSiguiente(mesId))} className={claseFlecha} aria-label={`Ir a ${nombreMes(mesSiguiente(mesId))}`}>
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
    // key: al cambiar de mes, el botón arranca de cero (sin quedar en "Armando…")
    contenido = <ArmarMes key={mesId} uid={usuario.uid} mesId={mesId} />
  } else if (items.length === 0) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Este mes no tiene gastos.</p>
  } else {
    contenido = (
      <>
        <TotalesMes items={items} dolarDelMes={mes.dolarTarjeta} />
        <ListaVencimientos uid={usuario.uid} mesId={mesId} items={items} mes={mes} />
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
