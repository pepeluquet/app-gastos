import { Link, useNavigate } from "react-router"
import { useConfig } from "@/hooks/useConfig"
import { useGastosFijos } from "@/hooks/useGastosFijos"
import { dolaresAPesos, formatearDolares, formatearPesos } from "@/lib/dinero"
import { MedioDePago } from "@/components/MedioDePago"
import { PastillaCategoria } from "@/components/PastillaCategoria"
import { calcularTotalFijos, ordenarGastosFijos } from "@/lib/gastoFijo"
import { describirReparto } from "@/lib/repartoFormulario"
import { cn } from "@/lib/utils"

// El monto como se cargó: pesos o dólares
function montoOriginal(gasto) {
  return gasto.moneda === "USD" ? formatearDolares(gasto.montoEstimado) : formatearPesos(gasto.montoEstimado)
}

// "Sauco · 100 % a Mauri" (vacío si no es de una casa ni se reparte)
function textoReparto(gasto) {
  return describirReparto(gasto, gasto.moneda === "USD" ? formatearDolares : formatearPesos)
}

// Para los gastos en dólares, cuánto son en pesos (o null si no aplica o falta la cotización)
function equivalenteEnPesos(gasto, dolarTarjeta) {
  if (gasto.moneda !== "USD" || !dolarTarjeta) return null
  return formatearPesos(dolaresAPesos(gasto.montoEstimado, dolarTarjeta))
}

function EtiquetaDesactivado() {
  return <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">Desactivado</span>
}

function Total({ total }) {
  return (
    <div className="border-b p-4">
      <p className="text-sm text-muted-foreground">Total de gastos fijos por mes</p>
      {total.faltaCotizacion ? (
        <>
          <p className="text-xl font-semibold">
            {formatearPesos(total.soloPesos)} + {formatearDolares(total.totalDolares)}
          </p>
          <p className="mt-1 text-sm text-amber-700">Cargá el dólar de tarjeta para ver el total en pesos.</p>
        </>
      ) : (
        <>
          <p className="text-xl font-semibold">{formatearPesos(total.totalPesos)}</p>
          {total.totalDolares > 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              Incluye {formatearDolares(total.totalDolares)} pasados a pesos con el dólar de tarjeta.
            </p>
          )}
        </>
      )}
    </div>
  )
}

// En el celular y pantallas medianas: una fila por gasto, con los datos en dos líneas
function ListaCelular({ gastos, dolarTarjeta }) {
  return (
    <ul className="divide-y lg:hidden">
      {gastos.map((gasto) => {
        const enPesos = equivalenteEnPesos(gasto, dolarTarjeta)
        return (
          <li key={gasto.id}>
            {/* Toda la fila es un enlace: tocarla abre la edición del gasto */}
            <Link
              to={`/fijos/${gasto.id}`}
              className={cn("flex justify-between gap-3 p-4 hover:bg-muted/50", !gasto.activo && "opacity-60")}
            >
            <div className="min-w-0">
              <p className="font-medium">
                {gasto.nombre}
                {!gasto.activo && <EtiquetaDesactivado />}
              </p>
              <p className="text-sm text-muted-foreground">
                <PastillaCategoria categoria={gasto.categoria} /> · <MedioDePago id={gasto.medioPago} /> · vence el {gasto.diaVencimiento}
              </p>
              {textoReparto(gasto) && <p className="text-sm text-primary">{textoReparto(gasto)}</p>}
            </div>
            <div className="shrink-0 text-right">
              <p className="whitespace-nowrap font-medium tabular-nums">{montoOriginal(gasto)}</p>
              {enPesos && <p className="whitespace-nowrap text-sm text-muted-foreground tabular-nums">{enPesos}</p>}
            </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

// En pantalla ancha (desde 1024 px): una tabla. Más angosta no entra al lado del menú
function TablaComputadora({ gastos, dolarTarjeta }) {
  const navigate = useNavigate()
  return (
    <table className="hidden w-full text-sm lg:table">
      <thead className="whitespace-nowrap text-left text-muted-foreground">
        <tr className="border-b">
          <th className="px-4 py-2 font-medium">Vence</th>
          <th className="px-4 py-2 font-medium">Gasto</th>
          <th className="px-4 py-2 font-medium">Categoría</th>
          <th className="px-4 py-2 font-medium">Medio de pago</th>
          <th className="px-4 py-2 text-right font-medium">Monto</th>
          <th className="px-4 py-2 text-right font-medium">En pesos</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {gastos.map((gasto) => (
          // Con el mouse se puede hacer clic en cualquier parte de la fila; con el teclado,
          // el nombre es un enlace (Tab + Enter), así también se puede usar sin mouse
          <tr
            key={gasto.id}
            onClick={() => navigate(`/fijos/${gasto.id}`)}
            className={cn("cursor-pointer hover:bg-muted/50", !gasto.activo && "opacity-60")}
          >
            <td className="px-4 py-3 tabular-nums">{gasto.diaVencimiento}</td>
            <td className="px-4 py-3 font-medium">
              <Link to={`/fijos/${gasto.id}`} className="hover:underline">
                {gasto.nombre}
              </Link>
              {!gasto.activo && <EtiquetaDesactivado />}
              {textoReparto(gasto) && <p className="text-xs font-normal text-primary">{textoReparto(gasto)}</p>}
            </td>
            <td className="px-4 py-3">
              <PastillaCategoria categoria={gasto.categoria} />
            </td>
            <td className="whitespace-nowrap px-4 py-3"><MedioDePago id={gasto.medioPago} /></td>
            <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{montoOriginal(gasto)}</td>
            <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted-foreground">
              {equivalenteEnPesos(gasto, dolarTarjeta) ?? (gasto.moneda === "USD" ? "—" : "")}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function ListaGastosFijos({ uid }) {
  const { gastos, cargando, error } = useGastosFijos(uid)
  const { config } = useConfig(uid)
  const dolarTarjeta = config?.dolarTarjeta ?? null

  if (cargando) return <p className="mt-6 text-sm text-muted-foreground">Cargando gastos fijos…</p>

  if (error) {
    return (
      <p role="alert" className="mt-6 text-sm text-destructive">
        {error}
      </p>
    )
  }

  if (gastos.length === 0) {
    return (
      <section className="mt-6 rounded-lg border bg-card p-8 text-center">
        <p className="font-medium">Todavía no cargaste gastos fijos</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Son los gastos que se repiten todos los meses, como Internet o la luz.
        </p>
      </section>
    )
  }

  const ordenados = ordenarGastosFijos(gastos)
  const total = calcularTotalFijos(gastos, dolarTarjeta)

  return (
    <section className="mt-6 rounded-lg border bg-card">
      <Total total={total} />
      <ListaCelular gastos={ordenados} dolarTarjeta={dolarTarjeta} />
      <TablaComputadora gastos={ordenados} dolarTarjeta={dolarTarjeta} />
    </section>
  )
}
