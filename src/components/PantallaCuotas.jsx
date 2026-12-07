import { Plus } from "lucide-react"
import { Link } from "react-router"
import { buttonVariants } from "@/components/ui/button"
import { useCompras } from "@/hooks/useCompras"
import { useConfig } from "@/hooks/useConfig"
import { estadoDeCompra, ordenarCompras } from "@/lib/compra"
import { proyeccionCuotas, totalDeLaProyeccion } from "@/lib/cuotas"
import { formatearDolares, formatearPesos, formatearPesosYDolares } from "@/lib/dinero"
import { mesActual, nombreMes } from "@/lib/fechas"
import { MedioDePago } from "@/components/MedioDePago"
import { PastillaCategoria } from "@/components/PastillaCategoria"
import { describirReparto } from "@/lib/repartoFormulario"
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
            <MedioDePago id={compra.tarjeta} /> <PastillaCategoria categoria={compra.categoria} />
            {compra.reparto && (
              <span className="text-primary">
                {" · "}
                {describirReparto(compra, compra.moneda === "USD" ? formatearDolares : formatearPesos)}
              </span>
            )}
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

const MESES_DE_PROYECCION = 6

// Cuánto suman las cuotas en los próximos meses, para ver cuándo se alivia cada resumen
function Proyeccion({ compras, dolarTarjeta, mesHoy }) {
  const meses = proyeccionCuotas(compras, mesHoy, MESES_DE_PROYECCION).map((mes) => ({
    ...mes,
    total: totalDeLaProyeccion(mes.porTarjeta, dolarTarjeta),
  }))
  // Sin cuotas en ningún mes (por ejemplo, todas terminadas o desactivadas), no se muestra
  if (meses.every((mes) => Object.keys(mes.porTarjeta).length === 0)) return null
  const hayDolaresSinConvertir = meses.some((mes) => mes.total.dolares > 0)
  const hayDolares = meses.some((mes) => Object.values(mes.porTarjeta).some((tarjeta) => tarjeta.dolares > 0))

  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">Próximos {MESES_DE_PROYECCION} meses</h2>
      <p className="mb-2 text-sm text-muted-foreground">Lo que suman las cuotas en el resumen de cada tarjeta.</p>
      <ul className="divide-y rounded-lg border bg-card">
        {meses.map((mes, indice) => {
          const anterior = meses[indice - 1]
          // Cuánto baja respecto del mes anterior (solo si los dos están todo en pesos)
          const baja =
            anterior && mes.total.dolares === 0 && anterior.total.dolares === 0
              ? anterior.total.pesos - mes.total.pesos
              : 0
          // Siempre en el mismo orden (BBVA, Mercado Pago), así se comparan fácil de un mes a otro
          const tarjetas = Object.entries(mes.porTarjeta).sort(([a], [b]) => a.localeCompare(b))
          return (
            <li key={mes.mes} className="flex justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium">{nombreMes(mes.mes)}</p>
                {tarjetas.length === 0 && <p className="text-sm text-muted-foreground">Sin cuotas</p>}
                {/* Cada tarjeta en su renglón: en el celular no se corta "Mercado Pago" por la mitad */}
                {tarjetas.map(([tarjeta, { pesos, dolares }]) => (
                  <p key={tarjeta} className="mt-1 text-sm text-muted-foreground">
                    <MedioDePago id={tarjeta} />{" "}
                    <span className="whitespace-nowrap tabular-nums">{formatearPesosYDolares(pesos, dolares)}</span>
                  </p>
                ))}
              </div>
              <div className="shrink-0 text-right">
                <p className="font-medium whitespace-nowrap tabular-nums">
                  {formatearPesosYDolares(mes.total.pesos, mes.total.dolares)}
                </p>
                {baja > 0 && (
                  <p className="text-xs whitespace-nowrap text-primary">↓ {formatearPesos(baja)} menos</p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {hayDolares && (
        <p className="mt-2 text-xs text-muted-foreground">
          {hayDolaresSinConvertir
            ? "Cargá el dólar de tarjeta (en Gastos fijos) para sumar los dólares a los pesos."
            : "En el total, las cuotas en dólares se pasan a pesos con el dólar de tarjeta de hoy."}
        </p>
      )}
    </section>
  )
}

function ListaCompras({ compras, mesHoy }) {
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

// Las compras se leen una sola vez acá y se pasan a la lista y a la proyección
function Contenido({ uid }) {
  const { compras, cargando, error } = useCompras(uid)
  const { config } = useConfig(uid)
  const mesHoy = mesActual()

  if (cargando) return <p className="mt-6 text-sm text-muted-foreground">Cargando compras…</p>
  if (error) {
    return (
      <p role="alert" className="mt-6 text-sm text-destructive">
        {error}
      </p>
    )
  }
  return (
    <>
      <ListaCompras compras={compras} mesHoy={mesHoy} />
      <Proyeccion compras={compras} dolarTarjeta={config?.dolarTarjeta ?? null} mesHoy={mesHoy} />
    </>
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
      <Contenido uid={usuario.uid} />
    </div>
  )
}
