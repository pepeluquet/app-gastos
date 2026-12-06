import { useEffect, useState } from "react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { guardarMesImportado, MesYaArmadoError, mesesQueExisten } from "@/hooks/useMes"
import { MESES_A_IMPORTAR } from "@/lib/datosImportacion"
import { direccionDelMes } from "@/lib/direcciones"
import { formatearPesos } from "@/lib/dinero"
import { nombreMes } from "@/lib/fechas"
import { prepararImportacion } from "@/lib/importar"
import { cn } from "@/lib/utils"
import { MENSAJE_SIN_CONEXION } from "@/lib/conexion"

// Importar el historial de la planilla (Etapa 8). Muestra los meses que hay en importacion/,
// cuáles ya están en la app y guarda los que faltan. Un mes que ya existe no se toca.
const MESES = prepararImportacion(MESES_A_IMPORTAR)

const TEXTO_ESTADO = {
  "ya-estaba": "Ya está en la app",
  pendiente: "Para importar",
  guardando: "Guardando…",
  importado: "Importado",
  error: "No se pudo guardar",
}

const COLOR_ESTADO = {
  "ya-estaba": "text-muted-foreground",
  pendiente: "text-amber-700",
  guardando: "text-muted-foreground",
  importado: "text-primary",
  error: "text-destructive",
}

function RenglonMes({ mes, estado }) {
  const { mesId, items, omitidos, total } = mes
  const pagoOtro = items.length - items.filter((item) => !item.pagaQuien || item.pagaQuien === "yo").length
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3">
      <div className="min-w-0">
        {estado === "ya-estaba" || estado === "importado" ? (
          <Link to={direccionDelMes(mesId)} className="font-medium capitalize underline-offset-4 hover:underline">
            {nombreMes(mesId)}
          </Link>
        ) : (
          <p className="font-medium capitalize">{nombreMes(mesId)}</p>
        )}
        <p className="text-sm text-muted-foreground">
          {items.length} gastos{pagoOtro > 0 && ` (${pagoOtro} pagados por Ina)`}
          {omitidos.length > 0 && ` · ${omitidos.length} renglones no se pueden importar`}
        </p>
      </div>
      <div className="text-right">
        <p className="font-medium whitespace-nowrap tabular-nums">{formatearPesos(total)}</p>
        <p className={cn("text-sm", COLOR_ESTADO[estado])}>{TEXTO_ESTADO[estado]}</p>
      </div>
    </li>
  )
}

export function PantallaImportar({ usuario }) {
  // Estado de cada mes: { "2026-05": "pendiente", ... }; null mientras se revisa cuáles existen
  const [estados, setEstados] = useState(null)
  const [errorLectura, setErrorLectura] = useState(null)
  const [importando, setImportando] = useState(false)

  useEffect(() => {
    let vigente = true
    mesesQueExisten(
      usuario.uid,
      MESES.map(({ mesId }) => mesId)
    )
      .then((existen) => {
        if (vigente) setEstados(Object.fromEntries(MESES.map(({ mesId }) => [mesId, existen.has(mesId) ? "ya-estaba" : "pendiente"])))
      })
      .catch((error) => {
        console.error("PantallaImportar:", error)
        if (vigente) setErrorLectura("No se pudo revisar qué meses ya están. Revisá tu conexión y recargá la página.")
      })
    return () => {
      vigente = false
    }
  }, [usuario.uid])

  const pendientes = MESES.filter(({ mesId }) => estados?.[mesId] === "pendiente" || estados?.[mesId] === "error")
  const totalPendiente = pendientes.reduce((suma, mes) => suma + mes.total, 0)

  // Se guardan de a uno: si uno falla, los demás siguen y se ve cuál quedó sin guardar
  async function importar() {
    if (!navigator.onLine) {
      setErrorLectura(MENSAJE_SIN_CONEXION)
      return
    }
    setErrorLectura(null)
    setImportando(true)
    for (const mes of pendientes) {
      setEstados((anteriores) => ({ ...anteriores, [mes.mesId]: "guardando" }))
      let estado = "importado"
      try {
        await guardarMesImportado(usuario.uid, mes.mesId, mes)
      } catch (error) {
        if (error instanceof MesYaArmadoError) estado = "ya-estaba"
        else {
          console.error("PantallaImportar:", mes.mesId, error)
          estado = "error"
        }
      }
      setEstados((anteriores) => ({ ...anteriores, [mes.mesId]: estado }))
    }
    setImportando(false)
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">Importar historial</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Los meses de la planilla "Control de cuentas", con todos los gastos ya pagados. Los meses que ya están en la app no
        se tocan.
      </p>

      {MESES.length === 0 ? (
        <p className="mt-6 rounded-lg border bg-card p-4 text-sm text-muted-foreground">
          No hay meses para importar. Los datos tienen que estar en la carpeta importacion/ del proyecto, y esta pantalla solo
          funciona al probar la app en la computadora.
        </p>
      ) : (
        <>
          {errorLectura && (
            <p role="alert" className="mt-6 text-sm text-destructive">
              {errorLectura}
            </p>
          )}
          {!estados && !errorLectura && <p className="mt-6 text-sm text-muted-foreground">Revisando qué meses ya están…</p>}
          {estados && (
            <>
              <ul className="mt-6 divide-y rounded-lg border bg-card" aria-live="polite">
                {MESES.map((mes) => (
                  <RenglonMes key={mes.mesId} mes={mes} estado={estados[mes.mesId]} />
                ))}
              </ul>
              <p className="mt-2 text-sm text-muted-foreground">
                El monto de cada mes es lo que salió de tu bolsillo (sin lo que pagó Ina), como en el resumen anual.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button onClick={importar} disabled={importando || pendientes.length === 0}>
                  {importando
                    ? "Importando…"
                    : pendientes.length === 0
                      ? "No hay meses para importar"
                      : `Importar ${pendientes.length} ${pendientes.length === 1 ? "mes" : "meses"}`}
                </Button>
                {pendientes.length > 0 && !importando && (
                  <p className="text-sm text-muted-foreground tabular-nums">Total: {formatearPesos(totalPendiente)}</p>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
