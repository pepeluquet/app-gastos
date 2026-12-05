import { useState } from "react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { useConfig } from "@/hooks/useConfig"
import { useGastosFijos } from "@/hooks/useGastosFijos"
import { armarYGuardarMes, MesYaArmadoError, useMes } from "@/hooks/useMes"
import { formatearDolares, formatearPesos, formatearPesosYDolares } from "@/lib/dinero"
import { mesAnterior, nombreMes } from "@/lib/fechas"
import { nombreMedioPago } from "@/lib/gastoFijo"
import { calcularTotalesMes, proponerGastosDelMes } from "@/lib/mes"

// Por día de vencimiento y, con el mismo día, por nombre (igual que la lista de gastos fijos)
function porDiaYNombre(a, b) {
  return a.gastoFijo.diaVencimiento - b.gastoFijo.diaVencimiento || a.gastoFijo.nombre.localeCompare(b.gastoFijo.nombre, "es")
}

// Un renglón de la lista: casilla, nombre, monto estimado y de dónde salió ese monto
function GastoPropuesto({ propuesta, tildado, onCambiar, nombreMesAnterior }) {
  const { gastoFijo, montoEstimado, origenMonto } = propuesta
  const formatear = gastoFijo.moneda === "USD" ? formatearDolares : formatearPesos

  return (
    <li>
      {/* Todo el renglón es la etiqueta de la casilla: se puede tocar en cualquier parte */}
      <label className="flex cursor-pointer items-center gap-3 p-4 hover:bg-muted/50">
        <input
          type="checkbox"
          checked={tildado}
          onChange={(evento) => onCambiar(gastoFijo.id, evento.target.checked)}
          className="size-5 shrink-0 accent-primary"
        />
        <div className={tildado ? "min-w-0 flex-1" : "min-w-0 flex-1 text-muted-foreground line-through"}>
          <p className="font-medium">{gastoFijo.nombre}</p>
          <p className="text-sm text-muted-foreground">
            Vence el {gastoFijo.diaVencimiento} · {nombreMedioPago(gastoFijo.medioPago)}
          </p>
        </div>
        <div className={tildado ? "shrink-0 text-right" : "shrink-0 text-right opacity-50"}>
          <p className="font-medium whitespace-nowrap tabular-nums">{formatear(montoEstimado)}</p>
          <p className="text-xs text-muted-foreground">
            {origenMonto === "mes-anterior" ? `real de ${nombreMesAnterior}` : "de la plantilla"}
          </p>
        </div>
      </label>
    </li>
  )
}

// Cuando el mes todavía no existe: muestra qué se va a copiar, deja destildar lo que no
// corresponde y lo crea. El estimado de cada gasto es su monto real del mes anterior
// (o el de la plantilla si no hay), ver proponerGastosDelMes.
export function PrepararMes({ uid, mesId }) {
  const { gastos, cargando: cargandoFijos } = useGastosFijos(uid)
  const { config, cargando: cargandoConfig } = useConfig(uid)
  const anterior = useMes(uid, mesAnterior(mesId))
  // Guardamos los destildados (no los tildados): así todo arranca tildado
  const [excluidos, setExcluidos] = useState(() => new Set())
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState(null)

  if (cargandoFijos || cargandoConfig || anterior.cargando) {
    return <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
  }

  const dolarTarjeta = config?.dolarTarjeta ?? null
  const propuestas = proponerGastosDelMes({ gastosFijos: gastos, itemsMesAnterior: anterior.items }).sort(porDiaYNombre)
  const tildadas = propuestas.filter(({ gastoFijo }) => !excluidos.has(gastoFijo.id))
  const hayDolares = tildadas.some(({ gastoFijo }) => gastoFijo.moneda === "USD")
  // El total se calcula como si fueran gastos del mes, todos Estimado: mismo cálculo que los totales del mes
  const totales = calcularTotalesMes(
    tildadas.map(({ gastoFijo, montoEstimado }) => ({ ...gastoFijo, montoEstimado, montoReal: null, pagado: false })),
    dolarTarjeta
  )
  // "Diciembre 2026" → "diciembre"
  const nombreMesAnterior = nombreMes(mesAnterior(mesId)).split(" ")[0].toLowerCase()

  function cambiar(gastoFijoId, tildado) {
    setExcluidos((anteriores) => {
      const nuevos = new Set(anteriores)
      if (tildado) nuevos.delete(gastoFijoId)
      else nuevos.add(gastoFijoId)
      return nuevos
    })
  }

  async function crear() {
    setCreando(true)
    setError(null)
    try {
      await armarYGuardarMes(uid, mesId, {
        gastosFijos: gastos,
        dolarTarjeta,
        itemsMesAnterior: anterior.items,
        excluidos: [...excluidos],
      })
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

  if (propuestas.length === 0) {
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

      <ul className="mt-4 divide-y rounded-lg border bg-card">
        {propuestas.map((propuesta) => (
          <GastoPropuesto
            key={propuesta.gastoFijo.id}
            propuesta={propuesta}
            tildado={!excluidos.has(propuesta.gastoFijo.id)}
            onCambiar={cambiar}
            nombreMesAnterior={nombreMesAnterior}
          />
        ))}
      </ul>

      <div className="mt-4 rounded-lg border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          {tildadas.length === 1 ? "1 gasto" : `${tildadas.length} gastos`}, total estimado
        </p>
        <p className="text-xl font-semibold tabular-nums">
          {formatearPesosYDolares(totales.total, totales.sinConvertir.total)}
        </p>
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

        <Button className="mt-4" onClick={crear} disabled={creando || tildadas.length === 0}>
          {creando ? "Creando…" : `Crear ${nombreMes(mesId)}`}
        </Button>
        {tildadas.length === 0 && (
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
