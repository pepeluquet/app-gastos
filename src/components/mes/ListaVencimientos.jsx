import { ChevronDown } from "lucide-react"
import { EstadoChip } from "@/components/mes/EstadoChip"
import { formatearDolares, formatearPesos, formatearPesosYDolares } from "@/lib/dinero"
import { nombreMedioPago } from "@/lib/gastoFijo"
import { armarVencimientos, calcularTotalesMes, estadoDelItem, montoDelItem, montoEnPesos } from "@/lib/mes"
import { cn } from "@/lib/utils"

// El día en un cuadradito a la izquierda; "?" si al resumen todavía le falta el día
function Dia({ dia }) {
  return (
    <div
      className={cn(
        "flex size-10 shrink-0 flex-col items-center justify-center rounded-lg text-sm font-semibold tabular-nums",
        dia === null ? "bg-amber-100 text-amber-800" : "bg-muted"
      )}
      aria-label={dia === null ? "Sin día de vencimiento" : `Vence el ${dia}`}
    >
      {dia ?? "?"}
    </div>
  )
}

// El monto que cuenta de un gasto: en pesos, o en dólares con su equivalente en pesos abajo
function MontoDelItem({ item, dolarDelMes }) {
  const monto = montoDelItem(item)
  if (item.moneda !== "USD") {
    return <p className="font-medium whitespace-nowrap tabular-nums">{formatearPesos(monto)}</p>
  }
  const enPesos = montoEnPesos(item, dolarDelMes)
  return (
    <>
      <p className="font-medium whitespace-nowrap tabular-nums">{formatearDolares(monto)}</p>
      {enPesos !== null && <p className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">{formatearPesos(enPesos)}</p>}
    </>
  )
}

// Un gasto que se paga desde una cuenta: es un vencimiento propio
function FilaGasto({ vencimiento, dolarDelMes }) {
  const { item } = vencimiento
  return (
    <li className="flex items-center gap-3 p-4">
      <Dia dia={vencimiento.dia} />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{item.nombre}</p>
        <p className="text-sm text-muted-foreground">{nombreMedioPago(item.medioPago)}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 text-right">
        <MontoDelItem item={item} dolarDelMes={dolarDelMes} />
        <EstadoChip estado={estadoDelItem(item)} />
      </div>
    </li>
  )
}

// Un resumen de tarjeta: un solo vencimiento que junta varios gastos.
// Usa <details> del navegador: se despliega tocándolo, sin código extra.
function FilaResumen({ vencimiento, dolarDelMes }) {
  const totales = calcularTotalesMes(vencimiento.items, dolarDelMes)
  const cantidad = vencimiento.items.length

  return (
    <li>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4 hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
          <Dia dia={vencimiento.dia} />
          <div className="min-w-0 flex-1">
            {/* La flechita va pegada a la última palabra, aunque el nombre ocupe dos renglones */}
            <p className="font-medium">
              {vencimiento.nombre}{" "}
              <ChevronDown
                className="inline size-4 align-[-2px] text-muted-foreground transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </p>
            <p className="text-sm text-muted-foreground">
              {cantidad === 1 ? "1 gasto" : `${cantidad} gastos`}
              {vencimiento.dia === null && <span className="text-amber-700"> · falta el día de vencimiento</span>}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 text-right">
            <p className="font-medium whitespace-nowrap tabular-nums">
              {formatearPesosYDolares(totales.total, totales.sinConvertir.total)}
            </p>
            <EstadoChip estado={vencimiento.estado} />
          </div>
        </summary>

        <ul className="divide-y border-t bg-muted/30">
          {vencimiento.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3 pr-4 pl-17">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{item.nombre}</p>
                <EstadoChip estado={estadoDelItem(item)} className="mt-1" />
              </div>
              <div className="shrink-0 text-right text-sm">
                <MontoDelItem item={item} dolarDelMes={dolarDelMes} />
              </div>
            </li>
          ))}
        </ul>
      </details>
    </li>
  )
}

// Todo lo que hay que pagar en el mes, por día
export function ListaVencimientos({ items, mes }) {
  const vencimientos = armarVencimientos(items, mes.diasResumen)
  const dolarDelMes = mes.dolarTarjeta

  return (
    <section className="mt-6">
      <h2 className="mb-2 text-lg font-semibold">Vencimientos</h2>
      <ul className="divide-y rounded-lg border bg-card">
        {vencimientos.map((vencimiento) =>
          vencimiento.tipo === "resumen" ? (
            <FilaResumen key={vencimiento.id} vencimiento={vencimiento} dolarDelMes={dolarDelMes} />
          ) : (
            <FilaGasto key={vencimiento.id} vencimiento={vencimiento} dolarDelMes={dolarDelMes} />
          )
        )}
      </ul>
    </section>
  )
}
