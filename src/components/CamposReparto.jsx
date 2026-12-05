import { Campo, Selector } from "@/components/CamposFormulario"
import { Input } from "@/components/ui/input"
import { CASAS, nombrePersona, PERSONAS, repartoSugeridoParaFormulario } from "@/lib/repartoFormulario"

// Los campos de casa, quién paga y reparto. Los usan el formulario de gasto fijo (todos)
// y el de compras en cuotas (soloReparto: con tarjeta pago yo y no es de ninguna casa).
//   propsDe(campo):  lo que necesita cada campo (valor, onChange, error), del formulario que lo usa;
//   setValores:      para cambiar varios campos juntos (la sugerencia al elegir casa);
//   moneda:          la del gasto, para el monto fijo ($ o US$).
export function CamposReparto({ valores, propsDe, setValores, errores, moneda, soloReparto = false }) {
  const casa = propsDe("casa")
  const persona = valores.repartoPersona
  const esMonto = valores.repartoTipo === "monto"

  // Al elegir una casa se propone su reparto (Sauco → 100 % Mauri, Duraznillo → 50 % Ina).
  // Se puede cambiar después; elegir "Ninguna" no toca el reparto.
  function cambiarCasa(evento) {
    casa.onChange(evento)
    const sugerido = repartoSugeridoParaFormulario(evento.target.value)
    if (sugerido) setValores((anteriores) => ({ ...anteriores, ...sugerido }))
  }

  return (
    <fieldset className="mt-6 border-t pt-4">
      <legend className="font-medium">{soloReparto ? "Reparto" : "Casa y reparto"}</legend>
      <p className="mb-4 text-sm text-muted-foreground">
        {soloReparto
          ? "Si la compra es compartida, cuánto le toca a la otra persona."
          : "Opcional. Al elegir la casa se propone el reparto de siempre; lo podés cambiar."}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        {!soloReparto && (
          <>
            <Campo id="casa" etiqueta="Casa" error={errores.casa}>
              <Selector {...casa} onChange={cambiarCasa}>
                <option value="">Ninguna</option>
                {CASAS.map(({ id, nombre }) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </Selector>
            </Campo>

            <Campo id="pagaQuien" etiqueta="¿Quién lo paga?" error={errores.pagaQuien}>
              <Selector {...propsDe("pagaQuien")}>
                {PERSONAS.map(({ id, nombre }) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </Selector>
            </Campo>
          </>
        )}

        <Campo id="repartoPersona" etiqueta="¿Se reparte?" error={errores.repartoPersona}>
          <Selector {...propsDe("repartoPersona")}>
            <option value="">No se reparte</option>
            {PERSONAS.filter(({ id }) => id !== "yo").map(({ id, nombre }) => (
              <option key={id} value={id}>
                Con {nombre}
              </option>
            ))}
          </Selector>
        </Campo>

        {persona && (
          <Campo id="repartoValor" etiqueta={`¿Cuánto le toca a ${nombrePersona(persona)}?`} error={errores.repartoValor}>
            <div className="flex items-center gap-2">
              <Selector {...propsDe("repartoTipo")} className="w-auto" aria-label="Porcentaje o monto fijo">
                <option value="porcentaje">Porcentaje</option>
                <option value="monto">Monto fijo</option>
              </Selector>
              {esMonto && <span className="text-muted-foreground">{moneda === "USD" ? "US$" : "$"}</span>}
              <Input
                {...propsDe("repartoValor")}
                inputMode={esMonto ? "decimal" : "numeric"}
                autoComplete="off"
                placeholder={esMonto ? "15.000" : "50"}
                className="w-28"
              />
              {!esMonto && <span className="text-muted-foreground">%</span>}
            </div>
          </Campo>
        )}
      </div>
    </fieldset>
  )
}
