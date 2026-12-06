import { Gift } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { agregarItem } from "@/hooks/useMes"
import { useSemestre } from "@/hooks/useSemestre"
import {
  esMesDeAguinaldo,
  esPagoDeAldana,
  itemDelAguinaldo,
  mesesDelSemestre,
  sugerirAguinaldo,
  yaTieneAguinaldo,
} from "@/lib/aguinaldo"
import { formatearPesos } from "@/lib/dinero"
import { nombreMes } from "@/lib/fechas"

// "2026-10" → "octubre" (sin el año: en el aviso se sobreentiende)
const nombreDelMes = (mesId) => nombreMes(mesId).split(" ")[0].toLowerCase()

// En junio y diciembre: sugiere el aguinaldo de Aldana (la mitad del mejor mes del semestre)
// y lo agrega al mes con un toque. Si ya está cargado, o no hay pagos a Aldana, no muestra nada.
export function AvisoAguinaldo({ uid, mesId, items }) {
  const activo = esMesDeAguinaldo(mesId) && !yaTieneAguinaldo(items)
  const { meses, cargando } = useSemestre(uid, mesId, activo)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  if (!activo || cargando) return null
  // El mes mismo va con sus gastos en tiempo real (por si recién se cargó lo de Aldana)
  const sugerencia = sugerirAguinaldo(mesId, [...meses, { mesId, items }])
  if (!sugerencia) return null

  const { monto, mejorMes, mejorMonto } = sugerencia
  const semestre = mesesDelSemestre(mesId)
  const desde = nombreDelMes(semestre[0])
  const hasta = nombreDelMes(semestre[5])

  async function agregar() {
    setGuardando(true)
    setError(null)
    try {
      // Copia del pago a Aldana de este mes el medio de pago, el día y el reparto
      await agregarItem(uid, mesId, itemDelAguinaldo(monto, items.find(esPagoDeAldana)))
      // Al guardarse, el aviso desaparece solo (el mes ya tiene el aguinaldo)
    } catch {
      setError("No se pudo agregar. Revisá tu conexión y probá de nuevo.")
      setGuardando(false)
    }
  }

  return (
    <section className="mt-6 rounded-lg border border-primary/30 bg-primary/5 p-4">
      <div className="flex items-start gap-3">
        <Gift className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="font-medium">Aguinaldo de Aldana</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Sugerido: <span className="font-medium text-foreground tabular-nums">{formatearPesos(monto)}</span>. Es la
            mitad de {nombreDelMes(mejorMes)} ({formatearPesos(mejorMonto)}), el mejor mes de {desde} a {hasta}.
          </p>
          {error && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button className="mt-3" size="sm" disabled={guardando} onClick={agregar}>
            {guardando ? "Agregando…" : "Agregarlo al mes"}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">Queda como gasto suelto: después lo podés editar o borrar.</p>
        </div>
      </div>
    </section>
  )
}
