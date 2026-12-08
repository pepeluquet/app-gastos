import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useConfig } from "@/hooks/useConfig"
import { actualizarItem } from "@/hooks/useMes"
import { formatearPesos } from "@/lib/dinero"
import { cambiosAlUsarHoras, formularioHorasInicial, horasATexto, prepararHorasAldana } from "@/lib/horasAldana"

// "Horas × valor hora" en el pago de Aldana, como el cuadrito de la planilla.
// El valor hora arranca con el de la configuración; si se usa uno nuevo, queda guardado para
// los meses que vienen. "Usar este monto" lo carga como monto real (sigue faltando pagarlo).
// Ya pagado, solo muestra la cuenta que se usó.
export function CalculadoraAldana({ uid, mesId, item }) {
  const { config, cargando, guardarValorHoraAldana } = useConfig(uid)

  if (item.pagado) {
    if (typeof item.horas !== "number") return null
    return (
      <p className="mb-2 text-sm text-muted-foreground">
        {horasATexto(item.horas)} h × {formatearPesos(item.valorHora)} la hora
      </p>
    )
  }
  if (cargando) return null
  // key: si cambia el valor hora guardado, el formulario arranca de nuevo con ese valor
  return (
    <FormularioHoras
      key={config?.valorHoraAldana ?? "sin-valor"}
      uid={uid}
      mesId={mesId}
      item={item}
      valorHoraConfig={config?.valorHoraAldana}
      guardarValorHoraAldana={guardarValorHoraAldana}
    />
  )
}

function FormularioHoras({ uid, mesId, item, valorHoraConfig, guardarValorHoraAldana }) {
  const [formulario, setFormulario] = useState(() => formularioHorasInicial(item, valorHoraConfig))
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [errorAlGuardar, setErrorAlGuardar] = useState(null)
  const idValor = `valor-hora-${item.id}`
  const idHoras = `horas-${item.id}`

  // La cuenta se muestra mientras se escribe, sin errores hasta tocar el botón
  const { calculo } = prepararHorasAldana(formulario)

  function cambiar(campo, valor) {
    setFormulario((anterior) => ({ ...anterior, [campo]: valor }))
    setErrores((anteriores) => ({ ...anteriores, [campo]: undefined }))
  }

  async function usarMonto(evento) {
    evento.preventDefault() // sin esto, el formulario recargaría la página
    const resultado = prepararHorasAldana(formulario)
    if (!resultado.calculo) {
      setErrores(resultado.errores)
      return
    }
    setGuardando(true)
    setErrorAlGuardar(null)
    try {
      await actualizarItem(uid, mesId, item.id, cambiosAlUsarHoras(resultado.calculo))
      if (resultado.calculo.valorHora !== valorHoraConfig) await guardarValorHoraAldana(resultado.calculo.valorHora)
    } catch (errorFirestore) {
      console.error("CalculadoraAldana:", errorFirestore.code, errorFirestore.message)
      setErrorAlGuardar("No se pudo guardar. Revisá tu conexión y probá de nuevo.")
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={usarMonto} noValidate className="mb-4 rounded-md border bg-muted/40 p-3">
      <p className="text-sm font-medium">Calcular por horas</p>
      <div className="mt-2 flex flex-wrap items-start gap-3">
        <div>
          <Label htmlFor={idHoras}>Horas trabajadas</Label>
          <Input
            id={idHoras}
            inputMode="decimal"
            autoComplete="off"
            placeholder="24"
            value={formulario.horas}
            onChange={(evento) => cambiar("horas", evento.target.value)}
            aria-invalid={errores.horas ? true : undefined}
            aria-describedby={errores.horas ? `${idHoras}-error` : undefined}
            className="mt-1 w-24"
          />
        </div>
        <div>
          <Label htmlFor={idValor}>Valor hora</Label>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-muted-foreground">$</span>
            <Input
              id={idValor}
              inputMode="decimal"
              autoComplete="off"
              placeholder="13.500"
              value={formulario.valorHora}
              onChange={(evento) => cambiar("valorHora", evento.target.value)}
              aria-invalid={errores.valorHora ? true : undefined}
              aria-describedby={errores.valorHora ? `${idValor}-error` : undefined}
              className="w-28"
            />
          </div>
        </div>
      </div>
      {errores.horas && (
        <p id={`${idHoras}-error`} role="alert" className="mt-2 text-sm text-destructive">
          {errores.horas}
        </p>
      )}
      {errores.valorHora && (
        <p id={`${idValor}-error`} role="alert" className="mt-2 text-sm text-destructive">
          {errores.valorHora}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <p className="tabular-nums" aria-live="polite">
          {calculo
            ? `${horasATexto(calculo.horas)} h × ${formatearPesos(calculo.valorHora)} = ${formatearPesos(calculo.monto)}`
            : "Completá las horas y el valor hora."}
        </p>
        <Button type="submit" size="sm" variant="outline" disabled={guardando}>
          {guardando ? "Guardando…" : "Usar este monto"}
        </Button>
      </div>
      {errorAlGuardar && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {errorAlGuardar}
        </p>
      )}
    </form>
  )
}
