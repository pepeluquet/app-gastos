import { useState } from "react"
import { Campo, Selector } from "@/components/CamposFormulario"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { borrarMovimientoIna, registrarPagoIna, useCuentaIna } from "@/hooks/useCuentaIna"
import {
  armarCuenta,
  FORMULARIO_PAGO_VACIO,
  LARGO_MAXIMO_NOTA,
  mesDeInicio,
  prepararPago,
  quienPagoTexto,
  textoDelSaldo,
} from "@/lib/cuentaIna"
import { formatearPesos } from "@/lib/dinero"
import { mesAnterior, nombreMes } from "@/lib/fechas"

const MENSAJE_ERROR_GUARDAR = "No se pudo guardar. Revisá tu conexión y probá de nuevo."

// Con signo, para que se vea hacia qué lado mueve: "+ $ 80.000,00" o "− $ 1.713,58"
function conSigno(centavos) {
  if (centavos === 0) return formatearPesos(0)
  return `${centavos > 0 ? "+" : "−"} ${formatearPesos(Math.abs(centavos))}`
}

function Renglon({ nombre, detalle, monto, children }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p>{nombre}</p>
        {detalle && <p className="text-xs text-muted-foreground">{detalle}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {children}
        <p className="whitespace-nowrap tabular-nums">{conSigno(monto)}</p>
      </div>
    </li>
  )
}

// Un pago entre ustedes; se puede borrar si se cargó mal (pide confirmar con un segundo toque)
function RenglonPago({ uid, pago }) {
  const [confirmando, setConfirmando] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [error, setError] = useState(null)

  async function borrar() {
    setBorrando(true)
    setError(null)
    try {
      await borrarMovimientoIna(uid, pago.id)
    } catch {
      setError(MENSAJE_ERROR_GUARDAR)
      setBorrando(false)
    }
  }

  return (
    <Renglon nombre={quienPagoTexto(pago)} detalle={error ?? (pago.tipo === "ajuste" ? "Ajuste" : pago.nota || undefined)} monto={pago.monto}>
      {confirmando ? (
        <>
          <Button variant="destructive" size="sm" disabled={borrando} onClick={borrar}>
            {borrando ? "Borrando…" : "Sí, borrar"}
          </Button>
          <Button variant="ghost" size="sm" disabled={borrando} onClick={() => setConfirmando(false)}>
            No
          </Button>
        </>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setConfirmando(true)}>
          Borrar
        </Button>
      )}
    </Renglon>
  )
}

function FormularioPago({ uid, mesId, alTerminar }) {
  const [valores, setValores] = useState(FORMULARIO_PAGO_VACIO)
  const [errores, setErrores] = useState({})
  const [errorGuardar, setErrorGuardar] = useState(null)
  const [guardando, setGuardando] = useState(false)

  function propsDe(campo) {
    return {
      id: `pago-${campo}`,
      name: campo,
      value: valores[campo],
      onChange: (evento) => {
        setValores((anteriores) => ({ ...anteriores, [campo]: evento.target.value }))
        setErrores((anteriores) => ({ ...anteriores, [campo]: undefined }))
      },
      "aria-invalid": errores[campo] ? true : undefined,
      "aria-describedby": errores[campo] ? `pago-${campo}-error` : undefined,
    }
  }

  async function guardar(evento) {
    evento.preventDefault()
    const { pago, errores: encontrados } = prepararPago(valores, mesId)
    if (!pago) {
      setErrores(encontrados)
      document.getElementById(`pago-${Object.keys(encontrados)[0]}`)?.focus()
      return
    }
    setGuardando(true)
    setErrorGuardar(null)
    try {
      await registrarPagoIna(uid, pago)
      alTerminar()
    } catch {
      setErrorGuardar(MENSAJE_ERROR_GUARDAR)
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} noValidate className="border-t p-4">
      <p className="mb-3 font-medium">Registrar pago de {nombreMes(mesId)}</p>
      <div className="grid gap-4 md:grid-cols-3">
        <Campo id="pago-quien" etiqueta="¿Quién pagó?" error={errores.quien}>
          <Selector {...propsDe("quien")}>
            <option value="yo">Vos le pagaste a Ina</option>
            <option value="ina">Ina te pagó</option>
          </Selector>
        </Campo>
        <Campo id="pago-monto" etiqueta="Monto" error={errores.monto}>
          <Input inputMode="decimal" placeholder="80.000" {...propsDe("monto")} />
        </Campo>
        <Campo id="pago-nota" etiqueta="Nota (opcional)" error={errores.nota}>
          <Input maxLength={LARGO_MAXIMO_NOTA} placeholder="Ej. transferencia" {...propsDe("nota")} />
        </Campo>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar pago"}
        </Button>
        <Button type="button" variant="outline" disabled={guardando} onClick={alTerminar}>
          Cancelar
        </Button>
        {errorGuardar && (
          <p role="alert" className="text-sm text-destructive">
            {errorGuardar}
          </p>
        )}
      </div>
    </form>
  )
}

// La cuenta corriente con Ina: lo que venía de antes + el saldo de este mes + los pagos
// entre ustedes. Se arrastra mes a mes hasta que se ponen a mano.
export function CuentaIna({ uid, mesId, saldoDelMes }) {
  const { movimientos, mesesAnteriores, cargando, error } = useCuentaIna(uid, mesId)
  const [registrando, setRegistrando] = useState(false)

  if (error) {
    return (
      <p role="alert" className="mt-4 text-sm text-destructive">
        {error}
      </p>
    )
  }
  if (cargando) return <p className="mt-4 text-sm text-muted-foreground">Cargando la cuenta con Ina…</p>

  const inicio = mesDeInicio(movimientos)
  if (inicio !== null && mesId < inicio) {
    return (
      <p className="mt-4 rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        La cuenta con Ina arranca en {nombreMes(inicio)}.
      </p>
    )
  }

  // Sin movimientos todavía, la cuenta arranca este mes en cero
  const cuenta = armarCuenta({ meses: [...mesesAnteriores, { mesId, saldo: saldoDelMes }], movimientos })
  const esteMes = cuenta.at(-1) ?? { vieneDeAntes: 0, saldoDelMes, pagos: [], acumulado: saldoDelMes }
  const inicial = mesId === inicio ? movimientos.find((m) => m.tipo === "inicial" && m.mes === mesId) : null
  const { acumulado } = esteMes

  return (
    <div className="mt-4 rounded-lg border bg-card">
      <div className="px-4 pt-3">
        <p className="font-medium">Cuenta con Ina</p>
        <p className="text-xs text-muted-foreground">En +, a tu favor (Ina te debe). En −, a favor de Ina (le debés).</p>
      </div>
      <ul className="divide-y">
        <Renglon
          nombre="Viene de antes"
          detalle={inicial ? inicial.nota || "Saldo inicial" : `Saldo acumulado hasta ${nombreMes(mesAnterior(mesId))}`}
          monto={esteMes.vieneDeAntes}
        />
        <Renglon nombre="Saldo de este mes" detalle="Lo compartido de arriba" monto={esteMes.saldoDelMes} />
        {esteMes.pagos.map((pago) => (
          <RenglonPago key={pago.id} uid={uid} pago={pago} />
        ))}
      </ul>
      <div className="flex justify-between gap-3 border-t bg-primary/5 px-4 py-3 font-semibold text-primary">
        <p>Saldo acumulado: {textoDelSaldo(acumulado)}</p>
        {acumulado !== 0 && <p className="shrink-0 whitespace-nowrap tabular-nums">{formatearPesos(Math.abs(acumulado))}</p>}
      </div>
      {registrando ? (
        <FormularioPago uid={uid} mesId={mesId} alTerminar={() => setRegistrando(false)} />
      ) : (
        <div className="border-t p-4">
          <Button variant="outline" onClick={() => setRegistrando(true)}>
            Registrar pago
          </Button>
        </div>
      )}
    </div>
  )
}
