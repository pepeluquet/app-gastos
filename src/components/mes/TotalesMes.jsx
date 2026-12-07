import { Fragment } from "react"
import { EtiquetaTarjeta } from "@/components/MedioDePago"
import { formatearPesos, formatearPesosYDolares } from "@/lib/dinero"
import { colorDeTarjeta } from "@/lib/gastoFijo"
import { calcularTotalesMes, nombreDelResumen } from "@/lib/mes"
import { cn } from "@/lib/utils"

// La sigla con el color de la tarjeta, igual que en la lista de vencimientos
function MarcaTarjeta({ medioPago }) {
  const color = colorDeTarjeta(medioPago)
  if (!color) return null
  return (
    <span className="mr-1.5">
      <EtiquetaTarjeta color={color} />
    </span>
  )
}

// Fondo suave con el color de su estado: lo que falta pagar en ámbar (como "Pendiente"),
// lo pagado en verde (como "Pagado"). El total no lleva color: no es un estado.
const TONOS = {
  faltaPagar: { caja: "bg-amber-50", titulo: "text-amber-800" },
  pagado: { caja: "bg-accent", titulo: "text-primary" },
  neutro: { caja: "", titulo: "text-muted-foreground" },
}

// Un total: en pesos y, si el mes no tiene cotización, con los dólares sueltos al lado
function Dato({ titulo, pesos, dolares, destacado = false, tono = "neutro" }) {
  const { caja, titulo: colorTitulo } = TONOS[tono]
  return (
    <div className={cn("rounded-md px-3 py-2", caja)}>
      <p className={cn("text-sm", colorTitulo)}>{titulo}</p>
      <p className={destacado ? "text-2xl font-semibold tabular-nums" : "text-lg font-medium tabular-nums"}>
        {/* Cada monto entero en su renglón: puede cortar en el "+", pero nunca entre "US$" y el número */}
        {formatearPesosYDolares(pesos, dolares)
          .split(" + ")
          .map((parte, indice) => (
            // El " + " queda afuera del span: ahí es donde se puede cortar el renglón
            <Fragment key={parte}>
              {indice > 0 && " + "}
              <span className="whitespace-nowrap">{parte}</span>
            </Fragment>
          ))}
      </p>
    </div>
  )
}

// Arriba de todo: cuánto falta pagar (lo más importante), lo pagado, el total y lo de cada tarjeta
export function TotalesMes({ items, dolarDelMes }) {
  const totales = calcularTotalesMes(items, dolarDelMes)
  const { sinConvertir } = totales
  const tarjetas = Object.entries(totales.porTarjeta)

  return (
    <section className="mt-6 rounded-lg border bg-card p-4">
      <div className="-mx-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1">
          <Dato titulo="Falta pagar" pesos={totales.faltaPagar} dolares={sinConvertir.faltaPagar} destacado tono="faltaPagar" />
        </div>
        <Dato titulo="Pagado" pesos={totales.pagado} dolares={sinConvertir.pagado} tono="pagado" />
        <Dato titulo="Total del mes" pesos={totales.total} dolares={sinConvertir.total} />
      </div>

      {tarjetas.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t pt-3 text-sm">
          {tarjetas.map(([medioPago, total]) => (
            <p key={medioPago}>
              <MarcaTarjeta medioPago={medioPago} />
              <span className="text-muted-foreground">{nombreDelResumen(medioPago)}:</span>{" "}
              <span className="font-medium tabular-nums">{formatearPesos(total)}</span>
            </p>
          ))}
        </div>
      )}

      <p className="mt-3 text-xs text-muted-foreground">
        {dolarDelMes
          ? `Dólar de tarjeta de este mes: ${formatearPesos(dolarDelMes)}`
          : "Este mes no tiene dólar de tarjeta guardado."}
      </p>
      {totales.faltaCotizacion && (
        <p className="mt-1 text-sm text-amber-700">
          Los gastos en dólares se muestran aparte porque este mes no tiene dólar de tarjeta para pasarlos a pesos.
        </p>
      )}
    </section>
  )
}
