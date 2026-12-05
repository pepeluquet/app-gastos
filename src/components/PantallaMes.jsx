import { useState } from "react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { useConfig } from "@/hooks/useConfig"
import { useGastosFijos } from "@/hooks/useGastosFijos"
import { armarYGuardarMes, MesYaArmadoError, useMes } from "@/hooks/useMes"
import { formatearDolares, formatearPesos } from "@/lib/dinero"
import { mesActual, nombreMes } from "@/lib/fechas"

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

// Lista simple de los gastos del mes. La vista completa (vencimientos, estados y totales) es el paso E.
function ListaSimple({ items }) {
  const ordenados = [...items].sort((a, b) => a.vence - b.vence || a.nombre.localeCompare(b.nombre, "es"))
  return (
    <ul className="mt-6 divide-y rounded-lg border bg-card">
      {ordenados.map((item) => (
        <li key={item.id} className="flex justify-between gap-3 p-4">
          <div>
            <p className="font-medium">{item.nombre}</p>
            <p className="text-sm text-muted-foreground">vence el {item.vence} · Estimado</p>
          </div>
          <p className="whitespace-nowrap font-medium tabular-nums">
            {item.moneda === "USD" ? formatearDolares(item.montoEstimado) : formatearPesos(item.montoEstimado)}
          </p>
        </li>
      ))}
    </ul>
  )
}

export function PantallaMes({ usuario }) {
  const mesId = mesActual()
  const { mes, items, cargando, error } = useMes(usuario.uid, mesId)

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
    contenido = <ArmarMes uid={usuario.uid} mesId={mesId} />
  } else if (items.length === 0) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Este mes no tiene gastos.</p>
  } else {
    contenido = <ListaSimple items={items} />
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">{nombreMes(mesId)}</h1>
      {contenido}
    </div>
  )
}
