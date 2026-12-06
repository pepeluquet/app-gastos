import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router"
import { Campo, Selector } from "@/components/CamposFormulario"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { borrarInversion, crearInversion, editarInversion, useInversiones } from "@/hooks/useInversiones"
import {
  FONDOS,
  FORMULARIO_INVERSION_VACIO,
  formatearFecha,
  hoy,
  inversionAFormulario,
  prepararInversion,
} from "@/lib/inversiones"

const MENSAJE_ERROR_GUARDAR = "No se pudo guardar. Revisá tu conexión y probá de nuevo."

function Formulario({ uid, inversion, fondoInicial }) {
  const navigate = useNavigate()
  const editando = Boolean(inversion)
  const volver = () => navigate("/inversiones")
  const [valores, setValores] = useState(() =>
    editando
      ? inversionAFormulario(inversion)
      : { ...FORMULARIO_INVERSION_VACIO, fondo: FONDOS.includes(fondoInicial) ? fondoInicial : "FIMA", fecha: hoy() }
  )
  const [errores, setErrores] = useState({})
  const [errorGuardar, setErrorGuardar] = useState(null)
  const [guardando, setGuardando] = useState(false)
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
    const resultado = prepararInversion(valores)
    if (!resultado.inversion) {
      setErrores(resultado.errores)
      document.getElementById(Object.keys(resultado.errores)[0])?.focus()
      return
    }
    ejecutar(() =>
      editando ? editarInversion(uid, inversion.id, resultado.inversion) : crearInversion(uid, resultado.inversion)
    )
  }

  return (
    <form onSubmit={guardar} noValidate className="mt-6 rounded-lg border bg-card p-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Campo id="fondo" etiqueta="Fondo" error={errores.fondo}>
          <Selector {...propsDe("fondo")}>
            {FONDOS.map((fondo) => (
              <option key={fondo} value={fondo}>
                {fondo}
              </option>
            ))}
          </Selector>
        </Campo>

        <Campo id="fecha" etiqueta="Fecha" error={errores.fecha}>
          <Input {...propsDe("fecha")} type="date" />
        </Campo>

        <Campo id="aporte" etiqueta="Aporte de ese día" error={errores.aporte}>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">$</span>
            <Input {...propsDe("aporte")} inputMode="decimal" autoComplete="off" placeholder="0" />
          </div>
          <p className="text-xs text-muted-foreground">Vacío si ese día no pusiste plata.</p>
        </Campo>

        <Campo id="saldo" etiqueta="Saldo total ese día" error={errores.saldo}>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">$</span>
            <Input {...propsDe("saldo")} inputMode="decimal" autoComplete="off" placeholder="1.250.000" />
          </div>
          <p className="text-xs text-muted-foreground">Lo que vale todo el fondo, ya con el aporte.</p>
        </Campo>
      </div>

      {errorGuardar && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {errorGuardar}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <Button type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Guardar"}
        </Button>
        <Button type="button" variant="ghost" disabled={guardando} onClick={volver}>
          Cancelar
        </Button>
      </div>

      {editando && (
        <div className="mt-6 border-t pt-4">
          {confirmandoBorrar ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm">
                ¿Borrar la carga de {inversion.fondo} del {formatearFecha(inversion.fecha)}? No se puede deshacer.
              </p>
              <Button
                type="button"
                variant="destructive"
                disabled={guardando}
                onClick={() => ejecutar(() => borrarInversion(uid, inversion.id))}
              >
                Sí, borrar
              </Button>
              <Button type="button" variant="ghost" disabled={guardando} onClick={() => setConfirmandoBorrar(false)}>
                No
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" disabled={guardando} onClick={() => setConfirmandoBorrar(true)}>
              Borrar carga
            </Button>
          )}
        </div>
      )}
    </form>
  )
}

// Direcciones: /inversiones/nueva (con ?fondo=Cocos para elegirlo de entrada) y /inversiones/:id (editar)
export function FormularioInversion({ usuario }) {
  const { id } = useParams()
  const [busqueda] = useSearchParams()
  const { inversiones, cargando, error } = useInversiones(usuario.uid)
  const inversion = id ? inversiones.find((i) => i.id === id) : null

  let contenido
  if (id && cargando) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
  } else if (id && error) {
    contenido = (
      <p role="alert" className="mt-6 text-sm text-destructive">
        {error}
      </p>
    )
  } else if (id && !inversion) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Esa carga no existe (quizás se borró).</p>
  } else {
    contenido = <Formulario key={id ?? "nueva"} uid={usuario.uid} inversion={inversion} fondoInicial={busqueda.get("fondo")} />
  }

  return (
    <div>
      <Link to="/inversiones" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Inversiones
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{id ? "Editar carga" : "Cargar inversión"}</h1>
      {contenido}
    </div>
  )
}
