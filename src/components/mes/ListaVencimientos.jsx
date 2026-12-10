import { Check, ChevronDown } from "lucide-react"
import { Fragment } from "react"
import { AccionesGasto, AccionesResumen } from "@/components/mes/AccionesMes"
import { EstadoChip } from "@/components/mes/EstadoChip"
import { clasesDeEstado } from "@/lib/colores"
import { formatearDolares, formatearPesos, formatearPesosYDolares } from "@/lib/dinero"
import { EtiquetaTarjeta } from "@/components/MedioDePago"
import { colorDeTarjeta, nombreCortoMedioPago } from "@/lib/gastoFijo"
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
  separarPorPagar,
  vencimientosDeIna,
} from "@/lib/mes"
import { mesSiguiente, nombreMes } from "@/lib/fechas"
import { comprasConTarjetaDelMes } from "@/lib/pagoConTarjeta"
import { describirReparto } from "@/lib/repartoFormulario"
import { cn } from "@/lib/utils"

// Clases del renglón que se toca para desplegar (<summary>): sin el triángulo del navegador
const RENGLON_DESPLEGABLE = "flex cursor-pointer list-none items-center gap-3 hover:bg-muted/50 [&::-webkit-details-marker]:hidden"

// Lo que se despliega abajo de un gasto o resumen arranca alineado con el nombre:
// px-3 (12 px) + el cuadradito del día (32 px) + gap-3 (12 px) = 56 px = pl-14
const SANGRIA = "pl-14"

// El día en un cuadradito a la izquierda, del color de su estado (como el cartel):
// así se ve cómo venís sin leer. Lo pagado lleva una tilde en vez del día, que ya no importa.
// "?" si al resumen todavía le falta el día. Sin estado (lo de Ina, compras con tarjeta): gris.
function Dia({ dia, estado }) {
  const pagado = estado === "pagado"
  return (
    <div
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold tabular-nums",
        estado ? clasesDeEstado(estado) : "bg-muted",
        dia === null && !pagado && "bg-amber-100 text-amber-800"
      )}
      aria-label={textoDelDia(dia, pagado)}
    >
      {pagado ? <Check className="size-4" aria-hidden="true" /> : (dia ?? "?")}
    </div>
  )
}

function textoDelDia(dia, pagado) {
  if (pagado) return dia === null ? "Pagado" : `Pagado, vencía el ${dia}`
  return dia === null ? "Sin día de vencimiento" : `Vence el ${dia}`
}

// La flechita que gira al desplegar. Cada <details> tiene su grupo (group / group/resumen),
// por eso la clase que la hace girar viene de afuera.
function Flechita({ girar = "group-open:rotate-180" }) {
  return (
    <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", girar)} aria-hidden="true" />
  )
}

// Un renglón compacto de dos líneas: nombre y monto arriba; detalle y estado abajo, en letra chica.
// El nombre puede ocupar hasta 2 líneas (line-clamp-2): cortarlo escondía cuál gasto era
// ("Resumen Merca…"). El detalle sí se corta con "…" (truncate): es información de apoyo.
function Renglon({ nombre, flechita, monto, detalle, derechaAbajo }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <p className="flex min-w-0 flex-1 items-center gap-1 font-medium leading-tight">
          <span className="line-clamp-2 break-words">{nombre}</span>
          {flechita}
        </p>
        <p className="shrink-0 font-medium whitespace-nowrap tabular-nums">{monto}</p>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <p className="min-w-0 flex-1 truncate">{detalle}</p>
        <div className="flex shrink-0 items-center gap-1.5">{derechaAbajo}</div>
      </div>
    </div>
  )
}

// Arriba va el monto en su moneda; si es en dólares, el equivalente en pesos va abajo, junto al estado
function montoPrincipal(item) {
  const monto = montoDelItem(item)
  return item.moneda === "USD" ? formatearDolares(monto) : formatearPesos(monto)
}

function PesosDeLosDolares({ item, dolarDelMes }) {
  if (item.moneda !== "USD") return null
  const enPesos = montoEnPesos(item, dolarDelMes)
  if (enPesos === null) return null
  return <span className="whitespace-nowrap tabular-nums">{formatearPesos(enPesos)}</span>
}

// "Sauco · 100 % a Mauri" o "Paga Ina · $ 15.000 a Ina" (null si no tiene casa ni reparto).
// Si lo paga otra persona, se aclara: ese gasto no suma en mis totales.
// Es una función y no un componente: un componente que no dibuja nada igual cuenta como "algo"
// para JuntarConPuntos, y dejaba un " ·" suelto al final.
function reparto(item) {
  const texto = describirReparto(item, item.moneda === "USD" ? formatearDolares : formatearPesos)
  if (!texto) return null
  return (
    <span key="reparto" className="text-primary">
      {texto}
    </span>
  )
}

// Junta los pedazos del detalle con " · ", salteando los vacíos
function JuntarConPuntos({ partes }) {
  const presentes = partes.filter(Boolean)
  return presentes.map((parte, indice) => (
    <Fragment key={indice}>
      {indice > 0 && " · "}
      {parte}
    </Fragment>
  ))
}

// Al cambiar el monto real o el pago (acá o desde otro dispositivo), el formulario arranca de nuevo
function claveAcciones(item) {
  return `${item.id}-${item.montoReal}-${item.pagado}-${item.conTarjeta}`
}

// Un gasto que se paga desde una cuenta: es un vencimiento propio.
// Tocándolo se despliegan sus acciones (monto real, marcar pagado).
// deIna: lo paga Ina con su tarjeta. No lleva estado ni "Marcar pagado": solo el monto,
// que es lo que cuenta para el saldo con ella.
// compraConTarjeta: está en "Compras con tarjeta de este mes" (va al resumen siguiente): sin estado.
function FilaGasto({ uid, mesId, vencimiento, dolarDelMes, deIna = false, compraConTarjeta = false }) {
  const { item } = vencimiento
  return (
    <li>
      <details className="group">
        <summary className={cn(RENGLON_DESPLEGABLE, "px-3 py-2")}>
          <Dia dia={vencimiento.dia} estado={vencimiento.estado} />
          <Renglon
            nombre={item.nombre}
            flechita={<Flechita />}
            monto={montoPrincipal(item)}
            detalle={
              <JuntarConPuntos
                partes={[
                  // En el bloque de compras con tarjeta, la tarjeta ya está en el título del grupo
                  compraConTarjeta ? null : nombreCortoMedioPago(item.medioPago),
                  reparto(item),
                ]}
              />
            }
            derechaAbajo={
              <>
                <PesosDeLosDolares item={item} dolarDelMes={dolarDelMes} />
                {!deIna && !compraConTarjeta && <EstadoChip estado={estadoDelItem(item)} chico />}
              </>
            }
          />
        </summary>
        <div className="border-t bg-muted/30 px-4 py-3">
          <AccionesGasto
            key={claveAcciones(item)}
            uid={uid}
            mesId={mesId}
            item={item}
            deIna={deIna}
          />
        </div>
      </details>
    </li>
  )
}

// "Cuota 9 de 12" (y "· la última" si termina este mes); null si no es una cuota
function textoCuota(item) {
  if (item.origen !== "compra") return null
  return (
    <span key="cuota">
      Cuota {item.cuota} de {item.cuotas}
      {item.cuota === item.cuotas && <span className="text-primary"> · la última</span>}
    </span>
  )
}

// Un gasto dentro de un resumen: se despliega para cargar su monto real (se paga con el resumen)
function GastoDelResumen({ uid, mesId, item, dolarDelMes }) {
  return (
    <li>
      <details className="group">
        <summary className={cn(RENGLON_DESPLEGABLE, "py-2 pr-3 text-sm", SANGRIA)}>
          <Renglon
            nombre={item.nombre}
            flechita={<Flechita />}
            monto={montoPrincipal(item)}
            detalle={<JuntarConPuntos partes={[textoCuota(item), reparto(item)]} />}
            derechaAbajo={
              <>
                <PesosDeLosDolares item={item} dolarDelMes={dolarDelMes} />
                <EstadoChip estado={estadoDelItem(item)} chico />
              </>
            }
          />
        </summary>
        <div className={cn("pr-4 pb-3", SANGRIA)}>
          <AccionesGasto key={claveAcciones(item)} uid={uid} mesId={mesId} item={item} conPago={false} />
        </div>
      </details>
    </li>
  )
}

// "17 gastos · Incluye US$ 38,12 · falta el día de vencimiento"
function DetalleResumen({ vencimiento }) {
  const cantidad = vencimiento.items.length
  const dolares = dolaresDelResumen(vencimiento.items)
  return (
    <JuntarConPuntos
      partes={[
        cantidad === 1 ? "1 gasto" : `${cantidad} gastos`,
        // Lo que hay que comprar en dólares (con dólares en cuenta no hay impuestos)
        dolares > 0 && (
          <span key="dolares">
            Incluye <span className="font-medium text-foreground tabular-nums">{formatearDolares(dolares)}</span>
          </span>
        ),
        vencimiento.dia === null && (
          <span key="dia" className="text-amber-700">
            falta el día de vencimiento
          </span>
        ),
      ]}
    />
  )
}

// La etiqueta de la tarjeta con su color de marca ("BBVA" azul, "MP" amarillo).
// El color va siempre con el nombre escrito: se entiende igual si no se distingue bien el color.
// La franja de color a la izquierda del resumen. Es una sombra hacia adentro (inset) y no un borde:
// un borde correría el contenido 4 px y dejaría de estar alineado con los demás renglones.
function estiloFranja(color) {
  return color ? { boxShadow: `inset 4px 0 0 ${color.fondo}` } : undefined
}

// Un resumen de tarjeta: un solo vencimiento que junta varios gastos.
// Usa <details> del navegador: se despliega tocándolo, sin código extra.
function FilaResumen({ uid, mesId, vencimiento, dolarDelMes }) {
  const totales = calcularTotalesMes(vencimiento.items, dolarDelMes)
  const color = colorDeTarjeta(vencimiento.medioPago)

  return (
    <li>
      <details className="group/resumen">
        <summary className={cn(RENGLON_DESPLEGABLE, "px-3 py-2")} style={estiloFranja(color)}>
          <Dia dia={vencimiento.dia} estado={vencimiento.estado} />
          <Renglon
            nombre={vencimiento.nombre}
            flechita={<Flechita girar="group-open/resumen:rotate-180" />}
            monto={formatearPesosYDolares(totales.total, totales.sinConvertir.total)}
            detalle={
              <>
                {color && <span className="mr-1.5"><EtiquetaTarjeta color={color} /></span>}
                <DetalleResumen vencimiento={vencimiento} />
              </>
            }
            derechaAbajo={<EstadoChip estado={vencimiento.estado} chico />}
          />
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
            <h3 className={cn("pt-2 pr-4 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase", SANGRIA)}>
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

// Lo que falta pagar arriba, a la vista; lo pagado abajo, plegado en "Pagados (5)".
// Así la lista se achica a medida que pagás y lo que importa no se mezcla con lo ya resuelto.
function ListaPorPagar({ uid, mesId, vencimientos, dolarDelMes }) {
  if (vencimientos.length === 0) return null
  const { porPagar, pagados } = separarPorPagar(vencimientos)
  const filas = (lista) =>
    lista.map((vencimiento) => (
      <Fila key={vencimiento.id} uid={uid} mesId={mesId} vencimiento={vencimiento} dolarDelMes={dolarDelMes} />
    ))

  return (
    <div className="space-y-2">
      {porPagar.length > 0 ? (
        <ul className="divide-y rounded-lg border bg-card">{filas(porPagar)}</ul>
      ) : (
        <p className="rounded-lg border bg-accent px-3 py-2 text-sm font-medium text-primary">No queda nada por pagar.</p>
      )}
      {pagados.length > 0 && (
        <details className="group/pagados rounded-lg border bg-card">
          <summary className={cn(RENGLON_DESPLEGABLE, "px-3 py-2 text-sm font-medium text-muted-foreground")}>
            <Check className="size-4 text-primary" aria-hidden="true" />
            <span className="flex-1">Pagados ({pagados.length})</span>
            <Flechita girar="group-open/pagados:rotate-180" />
          </summary>
          <ul className="divide-y border-t">{filas(pagados)}</ul>
        </details>
      )}
    </div>
  )
}

// Todo lo que hay que pagar en el mes, por día. Camuzzi y Servicoop de cada casa van aparte,
// en su propio bloque con el total, por lo importantes que son.
// Lo que paga Ina también va aparte: no es un gasto mío, solo cuenta para el saldo con ella.
// Lo cargado a una tarjeta este mes (conTarjeta) también va aparte: entra en el resumen del mes que viene.
export function ListaVencimientos({ uid, mesId, items, mes }) {
  const vencimientos = armarVencimientos(
    items.filter((item) => !loPagaIna(item) && !item.conTarjeta),
    mes.diasResumen
  )
  const deIna = vencimientosDeIna(items)
  const comprasConTarjeta = comprasConTarjetaDelMes(
    items.filter((item) => !loPagaIna(item)),
    mes.dolarTarjeta,
    montoEnPesos
  )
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
        <ListaPorPagar uid={uid} mesId={mesId} vencimientos={resto} dolarDelMes={dolarDelMes} />
      </section>

      {servicios.length > 0 && (
        <section className="mt-6">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Servicios de las casas</h2>
            <p className="text-sm whitespace-nowrap text-muted-foreground">
              Total <span className="font-medium text-foreground tabular-nums">{formatearPesos(totalServicios)}</span>
            </p>
          </div>
          <ListaPorPagar uid={uid} mesId={mesId} vencimientos={servicios} dolarDelMes={dolarDelMes} />
        </section>
      )}

      {comprasConTarjeta.length > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Compras con tarjeta de este mes</h2>
          <p className="mb-2 text-sm text-muted-foreground">
            Van al resumen de {nombreMes(mesSiguiente(mesId))}: no suman en este mes.
          </p>
          <div className="space-y-3">
            {comprasConTarjeta.map((grupo) => {
              const color = colorDeTarjeta(grupo.tarjeta)
              const vencimientosDelGrupo = [...grupo.items]
                .sort((a, b) => (a.vence ?? 99) - (b.vence ?? 99) || a.nombre.localeCompare(b.nombre, "es"))
                .map((item) => ({ tipo: "gasto", id: item.id, nombre: item.nombre, dia: item.vence ?? null, item }))
              return (
                <div key={grupo.tarjeta} className="rounded-lg border bg-card" style={estiloFranja(color)}>
                  <div className="flex items-center justify-between gap-3 px-3 py-2">
                    <p className="flex items-center gap-2 font-medium">
                      {color && <EtiquetaTarjeta color={color} />}
                      {grupo.nombre}
                    </p>
                    <p className="text-sm whitespace-nowrap text-muted-foreground">
                      Total{" "}
                      <span className="font-medium text-foreground tabular-nums">
                        {formatearPesosYDolares(grupo.total, grupo.dolares)}
                      </span>
                    </p>
                  </div>
                  <ul className="divide-y border-t">
                    {vencimientosDelGrupo.map((vencimiento) => (
                      <FilaGasto
                        key={vencimiento.id}
                        uid={uid}
                        mesId={mesId}
                        vencimiento={vencimiento}
                        dolarDelMes={dolarDelMes}
                        compraConTarjeta
                      />
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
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
              <FilaGasto key={vencimiento.id} uid={uid} mesId={mesId} vencimiento={vencimiento} dolarDelMes={dolarDelMes} deIna />
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
