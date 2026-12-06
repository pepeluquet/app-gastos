import { ChevronDown } from "lucide-react"
import { AccionesGasto, AccionesResumen } from "@/components/mes/AccionesMes"
import { EstadoChip } from "@/components/mes/EstadoChip"
import { formatearDolares, formatearPesos, formatearPesosYDolares } from "@/lib/dinero"
import { nombreMedioPago } from "@/lib/gastoFijo"
import {
  agruparGastosDelResumen,
  armarVencimientos,
  calcularTotalesMes,
  dolaresDelResumen,
  esServicioDeCasa,
  estadoDelItem,
  loPagaIna,
  montoDelItem,
  montoEnPesos,
  vencimientosDeIna,
} from "@/lib/mes"
import { describirReparto } from "@/lib/repartoFormulario"
import { cn } from "@/lib/utils"

// Clases del renglón que se toca para desplegar (<summary>): sin el triángulo del navegador
const RENGLON_DESPLEGABLE = "flex cursor-pointer list-none items-center gap-3 hover:bg-muted/50 [&::-webkit-details-marker]:hidden"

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

// La flechita que gira al desplegar; va pegada a la última palabra del nombre
function Flechita() {
  return (
    <ChevronDown
      className="inline size-4 align-[-2px] text-muted-foreground transition-transform group-open:rotate-180"
      aria-hidden="true"
    />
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

// Al cambiar el monto real o el pago (acá o desde otro dispositivo), el formulario arranca de nuevo
// "Sauco · 100 % a Mauri" o "Paga Ina · $ 15.000 a Ina" (vacío si no tiene casa ni reparto).
// Si lo paga otra persona, se aclara: ese gasto no suma en mis totales.
function TextoReparto({ item, className }) {
  const texto = describirReparto(item, item.moneda === "USD" ? formatearDolares : formatearPesos)
  if (!texto) return null
  return <p className={cn("text-primary", className)}>{texto}</p>
}

function claveAcciones(item) {
  return `${item.id}-${item.montoReal}-${item.pagado}`
}

// Un gasto que se paga desde una cuenta: es un vencimiento propio.
// Tocándolo se despliegan sus acciones (monto real, marcar pagado).
function FilaGasto({ uid, mesId, vencimiento, dolarDelMes }) {
  const { item } = vencimiento
  return (
    <li>
      <details className="group">
        <summary className={cn(RENGLON_DESPLEGABLE, "p-4")}>
          <Dia dia={vencimiento.dia} />
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {item.nombre} <Flechita />
            </p>
            <p className="text-sm text-muted-foreground">{nombreMedioPago(item.medioPago)}</p>
            <TextoReparto item={item} className="text-sm" />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 text-right">
            <MontoDelItem item={item} dolarDelMes={dolarDelMes} />
            <EstadoChip estado={estadoDelItem(item)} />
          </div>
        </summary>
        <div className="border-t bg-muted/30 px-4 py-3">
          <AccionesGasto key={claveAcciones(item)} uid={uid} mesId={mesId} item={item} />
        </div>
      </details>
    </li>
  )
}

// Un gasto dentro de un resumen: se despliega para cargar su monto real (se paga con el resumen)
function GastoDelResumen({ uid, mesId, item, dolarDelMes }) {
  return (
    <li>
      <details className="group">
        <summary className={cn(RENGLON_DESPLEGABLE, "py-3 pr-4 pl-17")}>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">
              {item.nombre} <Flechita />
            </p>
            {/* Las cuotas de una compra dicen cuál es: "cuota 9 de 12" */}
            {item.origen === "compra" && (
              <p className="text-xs text-muted-foreground">
                Cuota {item.cuota} de {item.cuotas}
                {item.cuota === item.cuotas && <span className="text-primary"> · la última</span>}
              </p>
            )}
            <TextoReparto item={item} className="text-xs" />
            <EstadoChip estado={estadoDelItem(item)} className="mt-1" />
          </div>
          <div className="shrink-0 text-right text-sm">
            <MontoDelItem item={item} dolarDelMes={dolarDelMes} />
          </div>
        </summary>
        <div className="pr-4 pb-3 pl-17">
          <AccionesGasto key={claveAcciones(item)} uid={uid} mesId={mesId} item={item} conPago={false} />
        </div>
      </details>
    </li>
  )
}

// Un resumen de tarjeta: un solo vencimiento que junta varios gastos.
// Usa <details> del navegador: se despliega tocándolo, sin código extra.
function FilaResumen({ uid, mesId, vencimiento, dolarDelMes }) {
  const totales = calcularTotalesMes(vencimiento.items, dolarDelMes)
  const cantidad = vencimiento.items.length
  const dolares = dolaresDelResumen(vencimiento.items)

  return (
    <li>
      <details className="group/resumen">
        <summary className={cn(RENGLON_DESPLEGABLE, "p-4")}>
          <Dia dia={vencimiento.dia} />
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {vencimiento.nombre}{" "}
              <ChevronDown
                className="inline size-4 align-[-2px] text-muted-foreground transition-transform group-open/resumen:rotate-180"
                aria-hidden="true"
              />
            </p>
            <p className="text-sm text-muted-foreground">
              {cantidad === 1 ? "1 gasto" : `${cantidad} gastos`}
              {vencimiento.dia === null && <span className="text-amber-700"> · falta el día de vencimiento</span>}
            </p>
            {/* Lo que hay que comprar en dólares (con dólares en cuenta no hay impuestos) */}
            {dolares > 0 && (
              <p className="text-sm text-muted-foreground">
                Incluye <span className="font-medium whitespace-nowrap text-foreground tabular-nums">{formatearDolares(dolares)}</span>
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 text-right">
            <p className="font-medium whitespace-nowrap tabular-nums">
              {formatearPesosYDolares(totales.total, totales.sinConvertir.total)}
            </p>
            <EstadoChip estado={vencimiento.estado} />
          </div>
        </summary>

        <div className="border-t bg-muted/30 px-4 py-3">
          <AccionesResumen
            key={`${vencimiento.id}-${vencimiento.dia}`}
            uid={uid}
            mesId={mesId}
            vencimiento={vencimiento}
          />
        </div>

        {/* Separados en Fijos, Cuotas y Otros consumos, cada grupo con su título */}
        {agruparGastosDelResumen(vencimiento.items).map((grupo) => (
          <section key={grupo.id} aria-label={grupo.titulo} className="border-t bg-muted/30">
            <h3 className="pt-3 pr-4 pb-1 pl-17 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {grupo.titulo}
            </h3>
            <ul className="divide-y">
              {grupo.items.map((item) => (
                <GastoDelResumen key={item.id} uid={uid} mesId={mesId} item={item} dolarDelMes={dolarDelMes} />
              ))}
            </ul>
          </section>
        ))}
      </details>
    </li>
  )
}

function Fila({ uid, mesId, vencimiento, dolarDelMes }) {
  return vencimiento.tipo === "resumen" ? (
    <FilaResumen uid={uid} mesId={mesId} vencimiento={vencimiento} dolarDelMes={dolarDelMes} />
  ) : (
    <FilaGasto uid={uid} mesId={mesId} vencimiento={vencimiento} dolarDelMes={dolarDelMes} />
  )
}

// Todo lo que hay que pagar en el mes, por día. Camuzzi y Servicoop de cada casa van aparte,
// en su propio bloque con el total, por lo importantes que son.
// Lo que paga Ina también va aparte: no es un gasto mío, solo cuenta para el saldo con ella.
export function ListaVencimientos({ uid, mesId, items, mes }) {
  const vencimientos = armarVencimientos(items.filter((item) => !loPagaIna(item)), mes.diasResumen)
  const deIna = vencimientosDeIna(items)
  const servicios = vencimientos.filter(esServicioDeCasa)
  const resto = vencimientos.filter((vencimiento) => !esServicioDeCasa(vencimiento))
  const dolarDelMes = mes.dolarTarjeta
  const totalServicios = servicios.reduce((suma, v) => suma + (montoEnPesos(v.item, dolarDelMes) ?? 0), 0)
  const totalIna = deIna.reduce((suma, v) => suma + (montoEnPesos(v.item, dolarDelMes) ?? 0), 0)

  return (
    <>
      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold">Vencimientos</h2>
        <p className="mb-2 text-sm text-muted-foreground">Tocá un gasto o un resumen para cargar el monto real o pagarlo.</p>
        <ul className="divide-y rounded-lg border bg-card">
          {resto.map((vencimiento) => (
            <Fila key={vencimiento.id} uid={uid} mesId={mesId} vencimiento={vencimiento} dolarDelMes={dolarDelMes} />
          ))}
        </ul>
      </section>

      {servicios.length > 0 && (
        <section className="mt-6">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Servicios de las casas</h2>
            <p className="text-sm whitespace-nowrap text-muted-foreground">
              Total <span className="font-medium text-foreground tabular-nums">{formatearPesos(totalServicios)}</span>
            </p>
          </div>
          <ul className="divide-y rounded-lg border bg-card">
            {servicios.map((vencimiento) => (
              <Fila key={vencimiento.id} uid={uid} mesId={mesId} vencimiento={vencimiento} dolarDelMes={dolarDelMes} />
            ))}
          </ul>
        </section>
      )}

      {deIna.length > 0 && (
        <section className="mt-6">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Lo paga Ina</h2>
            <p className="text-sm whitespace-nowrap text-muted-foreground">
              Total <span className="font-medium text-foreground tabular-nums">{formatearPesos(totalIna)}</span>
            </p>
          </div>
          <p className="mb-2 text-sm text-muted-foreground">
            No suman en tus totales: lo que te toca a vos va al saldo con Ina, en Resúmenes.
          </p>
          <ul className="divide-y rounded-lg border bg-card">
            {deIna.map((vencimiento) => (
              <Fila key={vencimiento.id} uid={uid} mesId={mesId} vencimiento={vencimiento} dolarDelMes={dolarDelMes} />
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
