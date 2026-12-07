import { useState } from "react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { useCobrosFijos } from "@/hooks/useCobrosFijos"
import { useCompras } from "@/hooks/useCompras"
import { useConfig } from "@/hooks/useConfig"
import { useGastosFijos } from "@/hooks/useGastosFijos"
import { armarYGuardarMes, MesYaArmadoError, useMes } from "@/hooks/useMes"
import { cuotasDelMes } from "@/lib/cuotas"
import { formatearDolares, formatearPesos, formatearPesosYDolares } from "@/lib/dinero"
import { mesAnterior, nombreMes } from "@/lib/fechas"
import { MedioDePago } from "@/components/MedioDePago"
import { armarMes, calcularTotalesMes, proponerGastosDelMes } from "@/lib/mes"
import { gastosConTarjetaDelMesAnterior } from "@/lib/pagoConTarjeta"
import { describirReparto, nombrePersona } from "@/lib/repartoFormulario"
import { MENSAJE_SIN_CONEXION } from "@/lib/conexion"

// Por día de vencimiento y, con el mismo día, por nombre (igual que la lista de gastos fijos)
function porDiaYNombre(a, b) {
  return a.gastoFijo.diaVencimiento - b.gastoFijo.diaVencimiento || a.gastoFijo.nombre.localeCompare(b.gastoFijo.nombre, "es")
}

// Un renglón con casilla: todo el renglón es la etiqueta, se puede tocar en cualquier parte.
// Destildado, se tacha y se atenúa.
function RenglonConCasilla({ tildado, onCambiar, titulo, detalle, moneda, monto, nota }) {
  const formatear = moneda === "USD" ? formatearDolares : formatearPesos
  return (
    <li>
      <label className="flex cursor-pointer items-center gap-3 p-4 hover:bg-muted/50">
        <input
          type="checkbox"
          checked={tildado}
          onChange={(evento) => onCambiar(evento.target.checked)}
          className="size-5 shrink-0 accent-primary"
        />
        <div className={tildado ? "min-w-0 flex-1" : "min-w-0 flex-1 text-muted-foreground line-through"}>
          <p className="font-medium">{titulo}</p>
          <p className="text-sm text-muted-foreground">{detalle}</p>
        </div>
        <div className={tildado ? "shrink-0 text-right" : "shrink-0 text-right opacity-50"}>
          <p className="font-medium whitespace-nowrap tabular-nums">{formatear(monto)}</p>
          <p className="text-xs text-muted-foreground">{nota}</p>
        </div>
      </label>
    </li>
  )
}

// "Vence el 10 · [Tarjeta BBVA] · 50 % Ina": con nodos y no un texto unido, para que la tarjeta lleve su color
function DetalleGastoFijo({ gastoFijo }) {
  const reparto = describirReparto(gastoFijo, gastoFijo.moneda === "USD" ? formatearDolares : formatearPesos)
  return (
    <>
      Vence el {gastoFijo.diaVencimiento} · <MedioDePago id={gastoFijo.medioPago} />
      {reparto && ` · ${reparto}`}
    </>
  )
}

// Agrega o saca un id de un Set guardado en el estado (los destildados)
function cambiarEnSet(setEstado) {
  return (id, tildado) =>
    setEstado((anteriores) => {
      const nuevos = new Set(anteriores)
      if (tildado) nuevos.delete(id)
      else nuevos.add(id)
      return nuevos
    })
}

// Cuando el mes todavía no existe: muestra qué se va a copiar, deja destildar lo que no
// corresponde y lo crea. Dos listas:
// - gastos fijos: el estimado es su monto real del mes anterior (o el de la plantilla), ver proponerGastosDelMes;
// - cuotas de tarjeta: las compras que tienen cuota ese mes, ver cuotasDelMes.
export function PrepararMes({ uid, mesId }) {
  const { gastos, cargando: cargandoFijos } = useGastosFijos(uid)
  const { compras, cargando: cargandoCompras } = useCompras(uid)
  const { cobros: cobrosFijos, cargando: cargandoCobros } = useCobrosFijos(uid)
  const { config, cargando: cargandoConfig } = useConfig(uid)
  const anterior = useMes(uid, mesAnterior(mesId))
  // Guardamos los destildados (no los tildados): así todo arranca tildado
  const [excluidos, setExcluidos] = useState(() => new Set())
  const [cuotasExcluidas, setCuotasExcluidas] = useState(() => new Set())
  const [cobrosExcluidos, setCobrosExcluidos] = useState(() => new Set())
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState(null)

  if (cargandoFijos || cargandoCompras || cargandoCobros || cargandoConfig || anterior.cargando) {
    return <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
  }

  const dolarTarjeta = config?.dolarTarjeta ?? null
  const propuestas = proponerGastosDelMes({ gastosFijos: gastos, itemsMesAnterior: anterior.items }).sort(porDiaYNombre)
  const cuotas = cuotasDelMes(compras, mesId).sort(
    (a, b) => a.compra.tarjeta.localeCompare(b.compra.tarjeta) || a.compra.descripcion.localeCompare(b.compra.descripcion, "es")
  )
  const terminan = cuotas.filter((cuota) => cuota.esLaUltima)
  // Los gastos de cuenta que el mes anterior se pagaron con tarjeta: entran solos al resumen
  const conTarjeta = gastosConTarjetaDelMesAnterior(anterior.items, mesId)
  const cobros = cobrosFijos.filter((cobro) => cobro.activo).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))

  // Lo mismo que se va a guardar: así el total de acá y el del mes creado nunca dan distinto
  const datosDelMes = {
    mesId,
    gastosFijos: gastos,
    dolarTarjeta,
    itemsMesAnterior: anterior.items,
    excluidos: [...excluidos],
    compras,
    cuotasExcluidas: [...cuotasExcluidas],
    cobrosFijos,
    cobrosExcluidos: [...cobrosExcluidos],
  }
  const { items: aCrear, mes: mesACrear } = armarMes({ ...datosDelMes, mesAnterior: anterior.mes })
  const totalCobros = mesACrear.cobros.reduce((total, cobro) => total + cobro.monto, 0)
  const hayDeOtros = aCrear.some((item) => (item.pagaQuien ?? "yo") !== "yo")
  const totales = calcularTotalesMes(aCrear, dolarTarjeta)
  const hayDolares = aCrear.some((item) => item.moneda === "USD")
  // "Diciembre 2026" → "diciembre"
  const nombreMesAnterior = nombreMes(mesAnterior(mesId)).split(" ")[0].toLowerCase()

  async function crear() {
    // Armar el mes revisa en el servidor que no exista (una transacción): necesita conexión
    if (!navigator.onLine) {
      setError(MENSAJE_SIN_CONEXION)
      return
    }
    setCreando(true)
    setError(null)
    try {
      await armarYGuardarMes(uid, mesId, datosDelMes)
      // No hace falta hacer nada más: useMes está escuchando y muestra el mes apenas se guarda
    } catch (errorAlCrear) {
      // Si ya estaba creado (por ejemplo, desde el celular), useMes lo va a mostrar solo
      if (!(errorAlCrear instanceof MesYaArmadoError)) {
        console.error("armarYGuardarMes:", errorAlCrear)
        setError("No se pudo crear el mes. Revisá tu conexión y probá de nuevo.")
      }
      setCreando(false)
    }
  }

  if (propuestas.length === 0 && cuotas.length === 0) {
    return (
      <section className="mt-6 rounded-lg border bg-card p-6">
        <p className="font-medium">Preparar {nombreMes(mesId)}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Para prepararlo, primero cargá tus{" "}
          <Link to="/fijos" className="text-primary underline underline-offset-4">
            gastos fijos
          </Link>
          .
        </p>
      </section>
    )
  }

  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">Preparar {nombreMes(mesId)}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Destildá lo que no corresponde este mes.{" "}
        {anterior.mes
          ? `Cada monto es el real de ${nombreMesAnterior}; si no hay, el de la plantilla.`
          : `Como ${nombreMes(mesAnterior(mesId))} no está armado, los montos son los de la plantilla.`}{" "}
        Después los corregís cargando el monto real.
      </p>

      {terminan.length > 0 && (
        <p className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          <span className="font-medium text-primary">Terminan este mes: </span>
          {terminan.map(({ compra }) => `${compra.descripcion} (cuota ${compra.cuotas} de ${compra.cuotas})`).join(", ")}
        </p>
      )}

      {propuestas.length > 0 && (
        <>
          <h3 className="mt-4 mb-2 font-medium">Gastos fijos</h3>
          <ul className="divide-y rounded-lg border bg-card">
            {propuestas.map(({ gastoFijo, montoEstimado, origenMonto }) => (
              <RenglonConCasilla
                key={gastoFijo.id}
                tildado={!excluidos.has(gastoFijo.id)}
                onCambiar={(tildado) => cambiarEnSet(setExcluidos)(gastoFijo.id, tildado)}
                titulo={gastoFijo.nombre}
                detalle={<DetalleGastoFijo gastoFijo={gastoFijo} />}
                moneda={gastoFijo.moneda}
                monto={montoEstimado}
                nota={origenMonto === "mes-anterior" ? `real de ${nombreMesAnterior}` : "de la plantilla"}
              />
            ))}
          </ul>
        </>
      )}

      {cuotas.length > 0 && (
        <>
          <h3 className="mt-4 mb-2 font-medium">Cuotas de tarjeta</h3>
          <ul className="divide-y rounded-lg border bg-card">
            {cuotas.map(({ compra, numero, esLaUltima }) => (
              <RenglonConCasilla
                key={compra.id}
                tildado={!cuotasExcluidas.has(compra.id)}
                onCambiar={(tildado) => cambiarEnSet(setCuotasExcluidas)(compra.id, tildado)}
                titulo={compra.descripcion}
                detalle={
                  <>
                    Cuota {numero} de {compra.cuotas}
                    {esLaUltima && " (la última)"} · <MedioDePago id={compra.tarjeta} />
                  </>
                }
                moneda={compra.moneda}
                monto={compra.montoCuota}
                nota="por cuota"
              />
            ))}
          </ul>
        </>
      )}

      {conTarjeta.length > 0 && (
        <>
          <h3 className="mt-4 mb-1 font-medium">Pagados con tarjeta en {nombreMesAnterior}</h3>
          <p className="mb-2 text-sm text-muted-foreground">Entran solos al resumen de su tarjeta.</p>
          <ul className="divide-y rounded-lg border bg-card">
            {conTarjeta.map((gasto) => (
              <li key={gasto.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium">{gasto.nombre}</p>
                  <p className="text-sm text-muted-foreground">
                    <MedioDePago id={gasto.medioPago} />
                  </p>
                </div>
                <p className="shrink-0 font-medium whitespace-nowrap tabular-nums">
                  {(gasto.moneda === "USD" ? formatearDolares : formatearPesos)(gasto.montoReal)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}

      {cobros.length > 0 && (
        <>
          <h3 className="mt-4 mb-2 font-medium">Cobros del mes</h3>
          <ul className="divide-y rounded-lg border bg-card">
            {cobros.map((cobro) => (
              <RenglonConCasilla
                key={cobro.id}
                tildado={!cobrosExcluidos.has(cobro.id)}
                onCambiar={(tildado) => cambiarEnSet(setCobrosExcluidos)(cobro.id, tildado)}
                titulo={cobro.nombre}
                detalle={`Lo paga ${nombrePersona(cobro.persona)}`}
                moneda="ARS"
                monto={cobro.monto}
                nota="a cobrar"
              />
            ))}
          </ul>
        </>
      )}

      <div className="mt-4 rounded-lg border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          {aCrear.length === 1 ? "1 gasto" : `${aCrear.length} gastos`}, total estimado
        </p>
        <p className="text-xl font-semibold tabular-nums">
          {formatearPesosYDolares(totales.total, totales.sinConvertir.total)}
        </p>
        {hayDeOtros && (
          <p className="text-xs text-muted-foreground">Sin contar lo que pagan Ina o Mauri.</p>
        )}
        {totalCobros > 0 && (
          <p className="mt-1 text-sm">
            A cobrar: <span className="font-medium tabular-nums">{formatearPesos(totalCobros)}</span>
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {dolarTarjeta !== null
            ? `Dólar de tarjeta para este mes: ${formatearPesos(dolarTarjeta)}`
            : "Sin dólar de tarjeta cargado."}
        </p>
        {hayDolares && dolarTarjeta === null && (
          <p className="mt-2 text-sm text-amber-700">
            Los gastos en dólares no se van a poder pasar a pesos.{" "}
            <Link to="/fijos" className="underline underline-offset-4">
              Cargar el dólar de tarjeta
            </Link>
          </p>
        )}

        <Button className="mt-4" onClick={crear} disabled={creando || aCrear.length === 0}>
          {creando ? "Creando…" : `Crear ${nombreMes(mesId)}`}
        </Button>
        {aCrear.length === 0 && (
          <p className="mt-2 text-sm text-muted-foreground">Tildá al menos un gasto para crear el mes.</p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}
