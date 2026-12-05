import { Plus } from "lucide-react"
import { Link } from "react-router"
import { buttonVariants } from "@/components/ui/button"
import { useCompras } from "@/hooks/useCompras"
import { estadoDeCompra, ordenarCompras } from "@/lib/compra"
import { formatearDolares, formatearPesos } from "@/lib/dinero"
import { mesActual, nombreMes } from "@/lib/fechas"
import { nombreMedioPago } from "@/lib/gastoFijo"
import { cn } from "@/lib/utils"

// "Cuota 9 de 12 · termina en Marzo 2027", "Empieza en Enero 2027" o "Terminó en Junio 2026"
function TextoEstado({ compra, mesHoy }) {
  const estado = estadoDeCompra(compra, mesHoy)
  if (estado.tipo === "en-curso") {
    const esLaUltima = estado.cuota === compra.cuotas
    return (
      <>
        Cuota {estado.cuota} de {compra.cuotas} ·{" "}
        {esLaUltima ? <span className="text-primary">es la última</span> : `termina en ${nombreMes(estado.ultimoMes)}`}
      </>
    )
  }
  if (estado.tipo === "por-empezar") return <>Empieza en {nombreMes(estado.primeraCuota)}</>
  return <>Terminó en {nombreMes(estado.ultimoMes)}</>
}

function FilaCompra({ compra, mesHoy }) {
  const monto = compra.moneda === "USD" ? formatearDolares(compra.montoCuota) : formatearPesos(compra.montoCuota)
  const enCurso = estadoDeCompra(compra, mesHoy).tipo === "en-curso"

  return (
    <li>
      {/* Toda la fila es un enlace: tocarla abre la edición */}
      <Link
        to={`/cuotas/${compra.id}`}
        className={cn("flex justify-between gap-3 p-4 hover:bg-muted/50", (!compra.activo || !enCurso) && "opacity-60")}
      >
        <div className="min-w-0">
          <p className="font-medium">
            {compra.descripcion}
            {!compra.activo && (
              <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">Desactivada</span>
            )}
          </p>
          <p className="text-sm text-muted-foreground">
            {nombreMedioPago(compra.tarjeta)} · {compra.categoria}
          </p>
          <p className="text-sm">
            <TextoEstado compra={compra} mesHoy={mesHoy} />
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-medium whitespace-nowrap tabular-nums">{monto}</p>
          <p className="text-xs text-muted-foreground">por cuota</p>
        </div>
      </Link>
    </li>
  )
}

function ListaCompras({ uid }) {
  const { compras, cargando, error } = useCompras(uid)
  const mesHoy = mesActual()

  if (cargando) return <p className="mt-6 text-sm text-muted-foreground">Cargando compras…</p>
  if (error) {
    return (
      <p role="alert" className="mt-6 text-sm text-destructive">
        {error}
      </p>
    )
  }
  if (compras.length === 0) {
    return (
      <section className="mt-6 rounded-lg border bg-card p-8 text-center">
        <p className="font-medium">Todavía no cargaste compras en cuotas</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Cargalas una vez y la app suma sola cada cuota al resumen de su tarjeta cuando preparás el mes.
        </p>
      </section>
    )
  }

  return (
    <ul className="mt-6 divide-y rounded-lg border bg-card">
      {ordenarCompras(compras, mesHoy).map((compra) => (
        <FilaCompra key={compra.id} compra={compra} mesHoy={mesHoy} />
      ))}
    </ul>
  )
}

export function PantallaCuotas({ usuario }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Compras en cuotas</h1>
        <Link to="/cuotas/nueva" className={buttonVariants()}>
          <Plus aria-hidden="true" />
          Agregar compra
        </Link>
      </div>
      <ListaCompras uid={usuario.uid} />
    </div>
  )
}
