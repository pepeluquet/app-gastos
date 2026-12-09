import { useState } from "react"
import { Campo, Selector } from "@/components/CamposFormulario"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { guardarResumenGeneral } from "@/hooks/useMes"
import { cobrosDelMes } from "@/lib/cobroFijo"
import { cuentaDelMes } from "@/lib/cuentaIna"
import { centavosATexto, formatearDolares, formatearPesos, formatearPesosConSigno } from "@/lib/dinero"
import { calcularTotalesMes } from "@/lib/mes"
import { resumenConPersona } from "@/lib/repartos"
import {
  agregarOtro,
  calcularSobrante,
  LARGO_MAXIMO_DETALLE,
  leerResumenGeneral,
  MAXIMO_DE_OTROS,
  prepararIngreso,
  prepararOtro,
  quitarOtro,
} from "@/lib/resumenGeneral"
import { cn } from "@/lib/utils"

// El cuadro de la planilla: lo que entra en el mes contra los gastos, y cuánto sobra (o falta).
// Sueldo, ANSES, otros e "incluir Ina" se escriben a mano y se guardan en el mes;
// Mauri, Ina y los gastos salen de la app (ver src/lib/resumenGeneral.js).

const MENSAJE_ERROR_GUARDAR = "No se pudo guardar el resumen. Revisá tu conexión y probá de nuevo."

function Renglon({ nombre, detalle, children, tachado = false }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <div className={cn("min-w-0", tachado && "text-muted-foreground line-through")}>
        <p>{nombre}</p>
        {detalle && <p className="text-xs text-muted-foreground">{detalle}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </li>
  )
}

function Monto({ centavos, tachado = false }) {
  return (
    <p className={cn("whitespace-nowrap tabular-nums", tachado && "text-muted-foreground line-through")}>
      {formatearPesosConSigno(centavos)}
    </p>
  )
}

// Sueldo o ANSES: se escribe y se guarda al salir de la casilla (o con Enter)
function CampoIngreso({ id, nombre, monto, onGuardar }) {
  const [texto, setTexto] = useState(monto === null ? "" : centavosATexto(monto))
  const [error, setError] = useState(null)

  function guardar() {
    const resultado = prepararIngreso(texto)
    setError(resultado.error)
    if (!resultado.error && resultado.monto !== monto) onGuardar(resultado.monto)
  }

  return (
    <Renglon nombre={<label htmlFor={id}>{nombre}</label>} detalle={error && <span className="text-destructive">{error}</span>}>
      <Input
        id={id}
        inputMode="decimal"
        placeholder="0"
        className="w-36 text-right tabular-nums"
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
        onBlur={guardar}
        onKeyDown={(evento) => evento.key === "Enter" && evento.currentTarget.blur()}
        aria-invalid={error ? true : undefined}
      />
    </Renglon>
  )
}

// La línea de Ina, con la casilla para sacarla de la cuenta
function RenglonIna({ datosIna, incluida, onCambiar }) {
  if (datosIna.cargando) return <Renglon nombre="Ina" detalle="Cargando la cuenta con Ina…" />
  if (datosIna.error) return <Renglon nombre="Ina" detalle={<span className="text-destructive">{datosIna.error}</span>} />
  return (
    <Renglon
      nombre={
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={incluida}
            onChange={(evento) => onCambiar(evento.target.checked)}
            className="size-5 shrink-0 accent-primary"
          />
          Ina
        </label>
      }
      detalle={incluida ? "Saldo acumulado de la cuenta con Ina" : "No entra en la cuenta"}
    >
      <Monto centavos={datosIna.acumulado} tachado={!incluida} />
    </Renglon>
  )
}

function RenglonOtro({ otro, onQuitar }) {
  return (
    <Renglon nombre={otro.detalle} detalle={otro.tipo === "cobro" ? "Otro cobro" : "Otro pago"}>
      <Monto centavos={otro.tipo === "cobro" ? otro.monto : -otro.monto} />
      <Button variant="ghost" size="sm" onClick={onQuitar} aria-label={`Quitar ${otro.detalle}`}>
        Quitar
      </Button>
    </Renglon>
  )
}

const FORMULARIO_OTRO_VACIO = { detalle: "", tipo: "cobro", monto: "" }

// "Agregar otro": un cobro o un pago que no es fijo, ej. un premio o un regalo para papá
function FormularioOtro({ onAgregar, onCancelar }) {
  const [valores, setValores] = useState(FORMULARIO_OTRO_VACIO)
  const [errores, setErrores] = useState({})

  function propsDe(campo) {
    return {
      id: `otro-${campo}`,
      value: valores[campo],
      onChange: (evento) => setValores((anteriores) => ({ ...anteriores, [campo]: evento.target.value })),
      "aria-invalid": errores[campo] ? true : undefined,
    }
  }

  function agregar(evento) {
    evento.preventDefault()
    const { otro, errores: encontrados } = prepararOtro(valores)
    setErrores(encontrados)
    if (otro) onAgregar(otro)
  }

  return (
    <form onSubmit={agregar} noValidate className="border-t p-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Campo id="otro-detalle" etiqueta="Detalle" error={errores.detalle}>
          <Input maxLength={LARGO_MAXIMO_DETALLE} placeholder="Ej. regalo papá" {...propsDe("detalle")} />
        </Campo>
        <Campo id="otro-tipo" etiqueta="¿Cobro o pago?" error={errores.tipo}>
          <Selector {...propsDe("tipo")}>
            <option value="cobro">Cobro (suma)</option>
            <option value="pago">Pago (resta)</option>
          </Selector>
        </Campo>
        <Campo id="otro-monto" etiqueta="Monto" error={errores.monto}>
          <Input inputMode="decimal" placeholder="30.000" {...propsDe("monto")} />
        </Campo>
      </div>
      <div className="mt-4 flex gap-2">
        <Button type="submit">Agregar</Button>
        <Button type="button" variant="outline" onClick={onCancelar}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

// El número grande: en verde si sobra plata, en rojo si falta
function Resultado({ sobrante }) {
  const sobra = sobrante >= 0
  return (
    <div className={cn("flex justify-between gap-3 border-t px-4 py-3 font-semibold", sobra ? "bg-accent text-primary" : "bg-red-50 text-destructive")}>
      <p>{sobra ? "Te sobran" : "Te faltan"}</p>
      <p className="shrink-0 text-lg whitespace-nowrap tabular-nums">{formatearPesos(Math.abs(sobrante))}</p>
    </div>
  )
}

// Los números que salen de la app: Mauri, Ina (acumulado) y los gastos del mes
function numerosDeLaApp({ mesId, mes, items, datosCuenta }) {
  const dolarDelMes = mes.dolarTarjeta
  const saldoMauri = resumenConPersona({ items, persona: "mauri", dolarDelMes, cobros: cobrosDelMes(mes) }).saldo
  const saldoDelMesIna = resumenConPersona({ items, persona: "ina", dolarDelMes }).saldo
  const listo = !datosCuenta.cargando && !datosCuenta.error
  const cuenta = listo ? cuentaDelMes({ ...datosCuenta, mesId, saldoDelMes: saldoDelMesIna }) : null
  const datosIna = { cargando: datosCuenta.cargando, error: datosCuenta.error, acumulado: cuenta?.acumulado ?? 0 }
  return { saldoMauri, datosIna, totales: calcularTotalesMes(items, dolarDelMes) }
}

export function ResumenGeneral({ uid, mesId, mes, items, datosCuenta }) {
  const [agregando, setAgregando] = useState(false)
  const [error, setError] = useState(null)
  const resumen = leerResumenGeneral(mes.resumenGeneral)
  const { saldoMauri, datosIna, totales } = numerosDeLaApp({ mesId, mes, items, datosCuenta })
  const { sobrante } = calcularSobrante({ resumen, saldoMauri, saldoIna: datosIna.acumulado, gastos: totales.total })

  async function guardar(nuevo) {
    setError(null)
    try {
      await guardarResumenGeneral(uid, mesId, nuevo)
    } catch {
      setError(MENSAJE_ERROR_GUARDAR)
    }
  }

  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">Resumen general</h2>
      <p className="mb-2 text-sm text-muted-foreground">Lo que entra en el mes contra los gastos.</p>
      <div className="overflow-hidden rounded-lg border bg-card">
        <ul className="divide-y">
          <CampoIngreso id="ingreso-sueldo" nombre="Sueldo" monto={resumen.sueldo} onGuardar={(sueldo) => guardar({ ...resumen, sueldo })} />
          <CampoIngreso id="ingreso-anses" nombre="ANSES" monto={resumen.anses} onGuardar={(anses) => guardar({ ...resumen, anses })} />
          <Renglon nombre="Mauri" detalle="Lo que le cobrás este mes (de abajo)">
            <Monto centavos={saldoMauri} />
          </Renglon>
          {resumen.otros.map((otro) => (
            <RenglonOtro key={otro.id} otro={otro} onQuitar={() => guardar(quitarOtro(resumen, otro.id))} />
          ))}
          <RenglonIna datosIna={datosIna} incluida={resumen.incluirIna} onCambiar={(incluirIna) => guardar({ ...resumen, incluirIna })} />
          <Renglon
            nombre="Gastos del mes"
            detalle={totales.faltaCotizacion ? `Sin ${formatearDolares(totales.sinConvertir.total)}: el mes no tiene dólar de tarjeta` : "El total del mes"}
          >
            <Monto centavos={-totales.total} />
          </Renglon>
        </ul>
        {agregando ? (
          <FormularioOtro
            onAgregar={(otro) => {
              setAgregando(false)
              guardar(agregarOtro(resumen, otro, crypto.randomUUID()))
            }}
            onCancelar={() => setAgregando(false)}
          />
        ) : (
          resumen.otros.length < MAXIMO_DE_OTROS && (
            <div className="border-t px-4 py-3">
              <Button variant="outline" size="sm" onClick={() => setAgregando(true)}>
                Agregar otro cobro o pago
              </Button>
            </div>
          )
        )}
        <Resultado sobrante={sobrante} />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  )
}
