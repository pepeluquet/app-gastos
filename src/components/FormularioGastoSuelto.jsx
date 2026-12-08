import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router"
import { Campo, Selector } from "@/components/CamposFormulario"
import { CamposReparto } from "@/components/CamposReparto"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { borrarGastoSuelto, guardarGastoSuelto, useMes } from "@/hooks/useMes"
import { direccionDelMes } from "@/lib/direcciones"
import { esMesValido, mesSiguiente, nombreMes } from "@/lib/fechas"
import { CATEGORIAS, nombreMedioPago } from "@/lib/gastoFijo"
import { esGastoSuelto, FORMULARIO_SUELTO_VACIO, itemAFormulario, prepararGastoSuelto } from "@/lib/gastoSuelto"
import { esTarjeta } from "@/lib/mes"
import { mediosDelPerfil, perfilDe } from "@/lib/perfiles"

const MENSAJE_ERROR_GUARDAR = "No se pudo guardar. Revisá tu conexión y probá de nuevo."

// Agregar o editar un gasto suelto del mes (ej. un regalo compartido con Mauri)
function Formulario({ uid, mesId, item }) {
  const navigate = useNavigate()
  const editando = Boolean(item)
  const volver = () => navigate(direccionDelMes(mesId))
  const [valores, setValores] = useState(editando ? itemAFormulario(item) : FORMULARIO_SUELTO_VACIO)
  const [errores, setErrores] = useState({})
  const [errorGuardar, setErrorGuardar] = useState(null)
  const [guardando, setGuardando] = useState(false)
  // Borrar pide confirmar: el primer toque solo pregunta
  const [confirmandoBorrar, setConfirmandoBorrar] = useState(false)

  function propsDe(campo) {
    return {
      id: campo,
      name: campo,
      value: valores[campo],
      onChange: (evento) => {
        setValores((anteriores) => ({ ...anteriores, [campo]: evento.target.value }))
        setErrores((anteriores) => ({ ...anteriores, [campo]: undefined }))
      },
      "aria-invalid": errores[campo] ? true : undefined,
      "aria-describedby": errores[campo] ? `${campo}-error` : undefined,
    }
  }

  async function ejecutar(accion) {
    setGuardando(true)
    setErrorGuardar(null)
    try {
      await accion()
      volver()
    } catch {
      setErrorGuardar(MENSAJE_ERROR_GUARDAR)
      setGuardando(false)
    }
  }

  function guardar(evento) {
    evento.preventDefault()
    const resultado = prepararGastoSuelto(valores)
    if (!resultado.item) {
      setErrores(resultado.errores)
      document.getElementById(Object.keys(resultado.errores)[0])?.focus()
      return
    }
    ejecutar(() => guardarGastoSuelto(uid, mesId, editando ? item.id : null, resultado.item))
  }

  const prefijoMonto = valores.moneda === "USD" ? "US$" : "$"

  return (
    <form onSubmit={guardar} noValidate className="mt-6 rounded-lg border bg-card p-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Campo id="nombre" etiqueta="Nombre" error={errores.nombre} className="md:col-span-2">
          <Input {...propsDe("nombre")} placeholder="Ej.: Regalo cumpleaños" autoComplete="off" maxLength={60} />
        </Campo>

        <Campo id="categoria" etiqueta="Categoría" error={errores.categoria}>
          <Selector {...propsDe("categoria")}>
            <option value="" disabled>
              Elegí una categoría
            </option>
            {CATEGORIAS.map((categoria) => (
              <option key={categoria} value={categoria}>
                {categoria}
              </option>
            ))}
          </Selector>
        </Campo>

        <Campo id="medioPago" etiqueta="Medio de pago" error={errores.medioPago}>
          <Selector {...propsDe("medioPago")}>
            <option value="" disabled>
              Elegí un medio de pago
            </option>
            {mediosDelPerfil(perfilDe(uid)).map((medio) => (
              <option key={medio.id} value={medio.id}>
                {nombreMedioPago(medio.id)}
              </option>
            ))}
          </Selector>
        </Campo>

        <Campo id="moneda" etiqueta="Moneda" error={errores.moneda}>
          <Selector {...propsDe("moneda")}>
            <option value="ARS">Pesos</option>
            <option value="USD">Dólares</option>
          </Selector>
        </Campo>

        <Campo id="monto" etiqueta="Monto" error={errores.monto}>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{prefijoMonto}</span>
            <Input {...propsDe("monto")} inputMode="decimal" autoComplete="off" placeholder="110.000" />
          </div>
        </Campo>

        <Campo id="diaVencimiento" etiqueta="Día" error={errores.diaVencimiento}>
          <Input {...propsDe("diaVencimiento")} inputMode="numeric" autoComplete="off" placeholder="15" className="w-24" />
        </Campo>

        <div className="flex items-end">
          {esTarjeta(valores.medioPago) ? (
            // Una compra de hoy con tarjeta se paga con el resumen del mes que viene
            <fieldset>
              <legend className="text-sm font-medium">¿En qué resumen entra?</legend>
              {[
                { id: "siguiente", texto: `El de ${nombreMes(mesSiguiente(mesId))} (lo comprado este mes)` },
                { id: "este", texto: `El de ${nombreMes(mesId)} (ya vino en el resumen)` },
              ].map((opcion) => (
                <label key={opcion.id} className="mt-1 flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="resumen"
                    value={opcion.id}
                    checked={valores.resumen === opcion.id}
                    onChange={() => setValores((anteriores) => ({ ...anteriores, resumen: opcion.id }))}
                    className="size-4 accent-primary"
                  />
                  {opcion.texto}
                </label>
              ))}
            </fieldset>
          ) : (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={valores.pagado}
                onChange={(evento) => setValores((anteriores) => ({ ...anteriores, pagado: evento.target.checked }))}
                className="size-4 accent-primary"
              />
              Ya está pagado
            </label>
          )}
        </div>
      </div>

      {/* Casa, quién paga y reparto: solo en el perfil completo (perfiles.js) */}
      {perfilDe(uid).repartos && (
        <CamposReparto valores={valores} propsDe={propsDe} setValores={setValores} errores={errores} moneda={valores.moneda} />
      )}

      <p className="mt-4 text-sm text-muted-foreground">
        Un regalo a medias con Mauri: elegí "Se reparte con Mauri, 50 %". Si lo pagaste vos se suma a lo que le cobrás; si lo
        pagó él (en "¿Quién lo paga?"), se resta.
      </p>

      {errorGuardar && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {errorGuardar}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <Button type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Agregar gasto"}
        </Button>
        <Button type="button" variant="ghost" disabled={guardando} onClick={volver}>
          Cancelar
        </Button>
      </div>

      {editando && (
        <div className="mt-6 border-t pt-4">
          {confirmandoBorrar ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm">¿Borrar "{item.nombre}" de este mes? No se puede deshacer.</p>
              <Button
                type="button"
                variant="destructive"
                disabled={guardando}
                onClick={() => ejecutar(() => borrarGastoSuelto(uid, mesId, item))}
              >
                Sí, borrar
              </Button>
              <Button type="button" variant="ghost" disabled={guardando} onClick={() => setConfirmandoBorrar(false)}>
                No
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" disabled={guardando} onClick={() => setConfirmandoBorrar(true)}>
              Borrar gasto
            </Button>
          )}
        </div>
      )}
    </form>
  )
}

// Direcciones: /mes/2026-12/gasto/nuevo (agregar) y /mes/2026-12/gasto/:itemId (editar)
export function FormularioGastoSuelto({ usuario }) {
  const { mesId, itemId } = useParams()
  const valido = esMesValido(mesId)
  const { mes, items, cargando, error } = useMes(usuario.uid, valido ? mesId : "2000-01")
  if (!valido) return <Navigate to="/" replace />

  const item = itemId ? items.find((i) => i.id === itemId) : null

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
    contenido = <p className="mt-6 text-sm text-muted-foreground">Este mes todavía no está armado: primero preparalo.</p>
  } else if (itemId && (!item || !esGastoSuelto(item))) {
    contenido = (
      <p className="mt-6 text-sm text-muted-foreground">
        Ese gasto no existe o no es un gasto suelto (los fijos se cambian en Gastos fijos y las cuotas en Cuotas).
      </p>
    )
  } else {
    contenido = <Formulario key={itemId ?? "nuevo"} uid={usuario.uid} mesId={mesId} item={item} />
  }

  return (
    <div>
      <Link
        to={direccionDelMes(mesId)}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {nombreMes(mesId)}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{itemId ? "Editar gasto" : "Agregar gasto"}</h1>
      {contenido}
    </div>
  )
}
