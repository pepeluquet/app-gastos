import { Check } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, useParams } from "react-router"
import { CuentaIna } from "@/components/CuentaIna"
import { EncabezadoMes } from "@/components/EncabezadoMes"
import { ResumenGeneral } from "@/components/ResumenGeneral"
import { Button, buttonVariants } from "@/components/ui/button"
import { useCuentaIna } from "@/hooks/useCuentaIna"
import { guardarCobradoMauri, useMes } from "@/hooks/useMes"
import { cobrosDelMes } from "@/lib/cobroFijo"
import { colorDeCasa, colorDePersona } from "@/lib/colores"
import { direccionDelMes, direccionDeResumenes } from "@/lib/direcciones"
import { formatearPesos } from "@/lib/dinero"
import { esMesValido, mesActual } from "@/lib/fechas"
import { gastosPorCasa, ordenarFilasPorServicio, resumenConPersona } from "@/lib/repartos"
import { cn } from "@/lib/utils"

// Los tres resúmenes del mes: servicios por casa, a cobrarle a Mauri y compartidos con Ina.
// Todo sale de los gastos del mes (casa, pagaQuien y reparto) con los cálculos de repartos.js.

function Seccion({ titulo, descripcion, children }) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {descripcion && <p className="mb-2 text-sm text-muted-foreground">{descripcion}</p>}
      {children}
    </section>
  )
}

// Un renglón: nombre (con aclaración opcional) y monto a la derecha
function Renglon({ nombre, detalle, monto, signo = "" }) {
  return (
    <li className="flex justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p>{nombre}</p>
        {detalle && <p className="text-xs text-muted-foreground">{detalle}</p>}
      </div>
      <p className="shrink-0 whitespace-nowrap tabular-nums">
        {signo}
        {formatearPesos(monto)}
      </p>
    </li>
  )
}

// Una tarjeta con el color de la persona (o de la casa): franja al costado y título con fondo suave.
// La franja es un borde: acá todas las tarjetas lo llevan, así que quedan alineadas entre sí.
function TarjetaConColor({ color, titulo, children }) {
  return (
    <div
      className={cn("overflow-hidden rounded-lg border bg-card", color && "border-l-4")}
      style={color ? { borderLeftColor: color.fuerte } : undefined}
    >
      {titulo && (
        <p className="px-4 py-2 font-medium" style={color ? { backgroundColor: color.suave } : undefined}>
          {titulo}
        </p>
      )}
      {children}
    </div>
  )
}

function RenglonTotal({ texto, monto, destacado = false }) {
  return (
    <div className={cn("flex justify-between gap-3 border-t px-4 py-3 font-semibold", destacado && "bg-primary/5 text-primary")}>
      <p>{texto}</p>
      <p className="shrink-0 whitespace-nowrap tabular-nums">{formatearPesos(monto)}</p>
    </div>
  )
}

// "Estimado" al lado de los gastos que todavía no tienen el monto real
function detalleDelItem(item) {
  return item.montoReal == null ? "Estimado" : undefined
}

// Aviso de los gastos en dólares que no se pudieron sumar (el mes no tiene dólar de tarjeta)
function AvisoSinDolar({ items }) {
  if (items.length === 0) return null
  return (
    <p className="mt-2 text-sm text-amber-700">
      No se sumaron {items.map((item) => item.nombre).join(", ")}: están en dólares y este mes no tiene dólar de tarjeta.
    </p>
  )
}

function ServiciosPorCasa({ items, dolarDelMes }) {
  const casas = gastosPorCasa(items, dolarDelMes)
  if (casas.every((casa) => casa.items.length === 0 && casa.sinDolar.length === 0)) {
    return (
      <Seccion titulo="Servicios por casa">
        <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
          Ningún gasto de este mes tiene casa. Se elige en cada gasto fijo, en "Casa y reparto".
        </p>
      </Seccion>
    )
  }
  return (
    <Seccion titulo="Servicios por casa">
      <div className="grid gap-4 md:grid-cols-2">
        {casas.map((casa) => (
          <TarjetaConColor key={casa.casa} color={colorDeCasa(casa.casa)} titulo={casa.nombre}>
            {casa.items.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted-foreground">Sin gastos este mes.</p>
            ) : (
              <ul className="divide-y">
                {casa.items.map(({ item, monto }) => (
                  <Renglon key={item.id} nombre={item.nombre} detalle={detalleDelItem(item)} monto={monto} />
                ))}
              </ul>
            )}
            <RenglonTotal texto="Total" monto={casa.total} />
            <div className="px-4 empty:hidden">
              <AvisoSinDolar items={casa.sinDolar} />
            </div>
          </TarjetaConColor>
        ))}
      </div>
    </Seccion>
  )
}

function ACobrarleAMauri({ uid, mesId, mes, items }) {
  const resumen = resumenConPersona({ items, persona: "mauri", dolarDelMes: mes.dolarTarjeta, cobros: cobrosDelMes(mes) })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const cobrado = mes.cobradoMauri === true
  const hayAlgo = resumen.cobros.length + resumen.meDebe.length + resumen.leDebo.length + resumen.sinDolar.length > 0

  async function cambiarCobrado(valor) {
    setGuardando(true)
    setError(null)
    try {
      await guardarCobradoMauri(uid, mesId, valor)
    } catch {
      setError("No se pudo guardar. Revisá tu conexión y probá de nuevo.")
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Seccion titulo="A cobrarle a Mauri" descripcion="El alquiler, todo lo de Sauco y su parte de lo compartido.">
      {!hayAlgo ? (
        <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">Este mes no hay nada para cobrarle a Mauri.</p>
      ) : (
        <TarjetaConColor color={colorDePersona("mauri")}>
          <ul className="divide-y">
            {resumen.cobros.map((cobro) => (
              <Renglon key={cobro.nombre} nombre={cobro.nombre} monto={cobro.monto} />
            ))}
            {ordenarFilasPorServicio(resumen.meDebe).map(({ item, monto }) => (
              <Renglon key={item.id} nombre={item.nombre} detalle={detalleDelItem(item)} monto={monto} />
            ))}
            {ordenarFilasPorServicio(resumen.leDebo).map(({ item, monto }) => (
              <Renglon
                key={item.id}
                nombre={item.nombre}
                detalle={["Lo pagó Mauri: se descuenta tu parte", detalleDelItem(item)].filter(Boolean).join(" · ")}
                monto={monto}
                signo="− "
              />
            ))}
          </ul>
          <RenglonTotal texto={resumen.saldo >= 0 ? "Total a cobrar" : "Le debés a Mauri"} monto={Math.abs(resumen.saldo)} destacado />
          <div className="flex flex-wrap items-center gap-3 border-t p-4">
            {cobrado ? (
              <>
                <p className="flex items-center gap-1 font-medium text-primary">
                  <Check className="size-4" aria-hidden="true" />
                  Cobrado
                </p>
                <Button variant="ghost" size="sm" disabled={guardando} onClick={() => cambiarCobrado(false)}>
                  Deshacer
                </Button>
              </>
            ) : (
              <Button disabled={guardando} onClick={() => cambiarCobrado(true)}>
                {guardando ? "Guardando…" : "Marcar como cobrado"}
              </Button>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <div className="px-4 pb-3 empty:hidden">
            <AvisoSinDolar items={resumen.sinDolar} />
          </div>
        </TarjetaConColor>
      )}
    </Seccion>
  )
}

// Una de las dos columnas de Ina
function ColumnaIna({ titulo, filas }) {
  const total = filas.reduce((suma, { monto }) => suma + monto, 0)
  return (
    <TarjetaConColor color={colorDePersona("ina")} titulo={titulo}>
      {filas.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Nada este mes.</p>
      ) : (
        <ul className="divide-y">
          {filas.map(({ item, monto }) => (
            <Renglon key={item.id} nombre={item.nombre} detalle={detalleDelItem(item)} monto={monto} />
          ))}
        </ul>
      )}
      <RenglonTotal texto="Total" monto={total} />
    </TarjetaConColor>
  )
}

// Las dos columnas del mes y, abajo, la cuenta con Ina que se arrastra de mes a mes
function CompartidosConIna({ uid, mesId, mes, items, datosCuenta }) {
  const resumen = resumenConPersona({ items, persona: "ina", dolarDelMes: mes.dolarTarjeta })

  return (
    <Seccion titulo="Compartidos con Ina" descripcion="Lo de Duraznillo y lo demás que se reparte con Ina.">
      <div className="grid gap-4 md:grid-cols-2">
        <ColumnaIna titulo="Pagué yo, le toca a Ina" filas={resumen.meDebe} />
        <ColumnaIna titulo="Pagó Ina, me toca a mí" filas={resumen.leDebo} />
      </div>
      <AvisoSinDolar items={resumen.sinDolar} />
      <CuentaIna key={mesId} uid={uid} mesId={mesId} saldoDelMes={resumen.saldo} datosCuenta={datosCuenta} />
    </Seccion>
  )
}

// Los resúmenes de un mes ya armado. La cuenta con Ina se lee una sola vez acá, porque la usan
// el resumen general (saldo acumulado) y "Cuenta con Ina".
function ResumenesDelMes({ uid, mesId, mes, items }) {
  const datosCuenta = useCuentaIna(uid, mesId)
  const hayEstimados = items.some((item) => item.montoReal == null && (item.casa || item.reparto))
  return (
    <>
      {hayEstimados && (
        <p className="mt-4 text-sm text-muted-foreground">
          Los gastos que dicen "Estimado" todavía no tienen el monto real: los totales pueden cambiar.
        </p>
      )}
      <ResumenGeneral key={mesId} uid={uid} mesId={mesId} mes={mes} items={items} datosCuenta={datosCuenta} />
      <ServiciosPorCasa items={items} dolarDelMes={mes.dolarTarjeta} />
      <ACobrarleAMauri uid={uid} mesId={mesId} mes={mes} items={items} />
      <CompartidosConIna uid={uid} mesId={mesId} mes={mes} items={items} datosCuenta={datosCuenta} />
    </>
  )
}

// "/resumenes" muestra el mes actual; "/resumenes/2027-01" ese mes
export function PantallaResumenes({ usuario }) {
  const { mesId: mesDeLaDireccion } = useParams()
  const mesId = mesDeLaDireccion ?? mesActual()
  const { mes, items, cargando, error } = useMes(usuario.uid, esMesValido(mesId) ? mesId : mesActual())

  if (!esMesValido(mesId)) return <Navigate to="/resumenes" replace />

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
    contenido = (
      <section className="mt-6 rounded-lg border bg-card p-6">
        <p className="font-medium">Este mes todavía no está armado</p>
        <p className="mt-1 text-sm text-muted-foreground">Los resúmenes salen de los gastos del mes.</p>
        <Link to={direccionDelMes(mesId)} className={cn(buttonVariants(), "mt-4")}>
          Ir a prepararlo
        </Link>
      </section>
    )
  } else {
    contenido = <ResumenesDelMes uid={usuario.uid} mesId={mesId} mes={mes} items={items} />
  }

  return (
    <div>
      <EncabezadoMes mesId={mesId} direccion={direccionDeResumenes} titulo="Resúmenes" />
      {contenido}
    </div>
  )
}
