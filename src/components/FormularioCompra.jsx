import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { Campo, Selector } from "@/components/CamposFormulario"
import { CamposReparto } from "@/components/CamposReparto"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { perfilDe, tarjetasDelPerfil } from "@/lib/perfiles"
import { cambiarActivoCompra, crearCompra, editarCompra, useCompras } from "@/hooks/useCompras"
import { compraAFormulario, fechasDelFormulario, FORMULARIO_COMPRA_VACIO, prepararCompra } from "@/lib/compra"
import { mesActual, mesSiguiente, nombreMes } from "@/lib/fechas"
import { CATEGORIAS } from "@/lib/gastoFijo"

const MENSAJE_ERROR_GUARDAR = "No se pudo guardar. Revisá tu conexión y probá de nuevo."

function EnlaceVolver() {
  return (
    <Link to="/cuotas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden="true" />
      Compras en cuotas
    </Link>
  )
}

// Mientras se completa el formulario, muestra cuándo empieza y termina, para confirmar que está bien
function Resumen({ valores, mesHoy }) {
  const fechas = fechasDelFormulario(valores, mesHoy)
  if (!fechas) return null
  return (
    <p className="mt-4 rounded-lg bg-muted/50 p-3 text-sm">
      Primera cuota: <span className="font-medium">{nombreMes(fechas.primeraCuota)}</span> · Última:{" "}
      <span className="font-medium">{nombreMes(fechas.ultimoMes)}</span>
    </p>
  )
}

function Formulario({ uid, compra }) {
  const navigate = useNavigate()
  const mesHoy = mesActual()
  const editando = Boolean(compra)
  const [valores, setValores] = useState(editando ? compraAFormulario(compra, mesHoy) : FORMULARIO_COMPRA_VACIO)
  const [errores, setErrores] = useState({})
  const [errorGuardar, setErrorGuardar] = useState(null)
  const [guardando, setGuardando] = useState(false)

  // Lo que necesita cada campo: valor, cómo cambiarlo y si tiene error (igual que en gastos fijos)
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
      navigate("/cuotas")
    } catch {
      setErrorGuardar(MENSAJE_ERROR_GUARDAR)
      setGuardando(false)
    }
  }

  function guardar(evento) {
    evento.preventDefault()
    const resultado = prepararCompra(valores, mesHoy)
    if (Object.keys(resultado.errores).length > 0) {
      setErrores(resultado.errores)
      document.getElementById(Object.keys(resultado.errores)[0])?.focus()
      return
    }
    ejecutar(() => (editando ? editarCompra(uid, compra.id, resultado.compra) : crearCompra(uid, resultado.compra)))
  }

  const prefijoMonto = valores.moneda === "USD" ? "US$" : "$"

  return (
    <form onSubmit={guardar} noValidate className="mt-6 rounded-lg border bg-card p-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Campo id="descripcion" etiqueta="Qué compraste" error={errores.descripcion} className="md:col-span-2">
          <Input {...propsDe("descripcion")} placeholder="Ej.: Heladera" autoComplete="off" maxLength={60} />
        </Campo>

        <Campo id="tarjeta" etiqueta="Tarjeta" error={errores.tarjeta}>
          <Selector {...propsDe("tarjeta")}>
            <option value="" disabled>
              Elegí una tarjeta
            </option>
            {tarjetasDelPerfil(perfilDe(uid)).map((tarjeta) => (
              <option key={tarjeta.id} value={tarjeta.id}>
                {tarjeta.nombre}
              </option>
            ))}
          </Selector>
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

        <Campo id="moneda" etiqueta="Moneda" error={errores.moneda}>
          <Selector {...propsDe("moneda")}>
            <option value="ARS">Pesos</option>
            <option value="USD">Dólares</option>
          </Selector>
        </Campo>

        <Campo id="monto" etiqueta="Monto de cada cuota" error={errores.monto}>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{prefijoMonto}</span>
            <Input {...propsDe("monto")} inputMode="decimal" autoComplete="off" placeholder="50.000" />
          </div>
        </Campo>

        <Campo id="cuotas" etiqueta="Cantidad de cuotas" error={errores.cuotas}>
          <Input {...propsDe("cuotas")} inputMode="numeric" autoComplete="off" placeholder="12" className="w-24" />
        </Campo>

        <Campo id="cuotaActual" etiqueta={`¿Qué cuota pagás en ${nombreMes(mesHoy)}?`} error={errores.cuotaActual}>
          <Input {...propsDe("cuotaActual")} inputMode="numeric" autoComplete="off" placeholder="1" className="w-24" />
          <p className="text-xs text-muted-foreground">
            Poné 0 si la primera cuota todavía no llegó (llega en {nombreMes(mesSiguiente(mesHoy))}).
          </p>
        </Campo>
      </div>

      <Resumen valores={valores} mesHoy={mesHoy} />

      {/* El reparto: solo en el perfil completo (perfiles.js) */}
      {perfilDe(uid).repartos && (
        <CamposReparto
          valores={valores}
          propsDe={propsDe}
          setValores={setValores}
          errores={errores}
          moneda={valores.moneda}
          soloReparto
        />
      )}

      {errorGuardar && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {errorGuardar}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <Button type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Agregar compra"}
        </Button>
        <Button type="button" variant="ghost" disabled={guardando} onClick={() => navigate("/cuotas")}>
          Cancelar
        </Button>
      </div>

      {editando && (
        <div className="mt-6 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            {compra.activo
              ? "Si la cancelaste o la cargaste por error, desactivala: deja de sumarse a los meses nuevos, pero no se borra."
              : "Esta compra está desactivada: no se suma a los meses nuevos ni a la proyección."}
          </p>
          <Button
            type="button"
            variant={compra.activo ? "destructive" : "outline"}
            className="mt-3"
            disabled={guardando}
            onClick={() => ejecutar(() => cambiarActivoCompra(uid, compra.id, !compra.activo))}
          >
            {compra.activo ? "Desactivar compra" : "Reactivar compra"}
          </Button>
        </div>
      )}
    </form>
  )
}

// Sirve para /cuotas/nueva (sin id) y /cuotas/:id (editar)
export function FormularioCompra({ usuario }) {
  const { id } = useParams()
  const { compras, cargando, error } = useCompras(usuario.uid)
  const compra = id ? compras.find((c) => c.id === id) : null

  let contenido
  if (!id) {
    contenido = <Formulario uid={usuario.uid} compra={null} />
  } else if (cargando) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
  } else if (error) {
    contenido = (
      <p role="alert" className="mt-6 text-sm text-destructive">
        {error}
      </p>
    )
  } else if (!compra) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Esa compra no existe. Volvé a la lista y elegí otra.</p>
  } else {
    contenido = <Formulario key={compra.id} uid={usuario.uid} compra={compra} />
  }

  return (
    <div>
      <EnlaceVolver />
      <h1 className="mt-2 text-2xl font-semibold">{id ? "Editar compra" : "Nueva compra en cuotas"}</h1>
      {contenido}
    </div>
  )
}
