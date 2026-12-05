import { textoACentavos } from "@/lib/dinero"

// Recibe lo que escribió el usuario ("1.525") y devuelve { centavos, error }:
// si el valor sirve, centavos tiene la cotización (152500) y error es null;
// si no, centavos es null y error dice qué corregir.
export function prepararDolarTarjeta(texto) {
  const limpio = String(texto ?? "").trim()
  if (!limpio) return { centavos: null, error: "Escribí el valor del dólar de tarjeta, por ejemplo 1.525." }

  const centavos = textoACentavos(limpio)
  if (centavos === null) {
    return { centavos: null, error: "Ese valor no es válido. Escribilo así: 1.525 o 1.525,50." }
  }
  if (centavos <= 0) return { centavos: null, error: "El dólar de tarjeta tiene que ser mayor a cero." }

  return { centavos, error: null }
}
