import { colorDeTarjeta, nombreCortoMedioPago, nombreMedioPago } from "@/lib/gastoFijo"
import { cn } from "@/lib/utils"

// Pastilla con el color de la tarjeta. El color va de fondo y no de letra:
// el amarillo de Mercado Pago no se lee como letra sobre blanco.
// chico: solo la sigla ("BBVA", "MP"), para los renglones de letra chica.
export function EtiquetaTarjeta({ color, texto = color.etiqueta, chico = true }) {
  return (
    <span
      className={cn(
        "inline-block rounded whitespace-nowrap",
        chico ? "px-1 text-[10px] leading-4 font-bold tracking-wide" : "px-1.5 text-xs leading-5 font-semibold"
      )}
      style={{ backgroundColor: color.fondo, color: color.texto }}
    >
      {texto}
    </span>
  )
}

// El medio de pago tal como se muestra en las listas: las tarjetas con su color, así se
// reconocen de un vistazo; las cuentas como texto común (no llevan color).
export function MedioDePago({ id }) {
  const color = colorDeTarjeta(id)
  if (!color) return nombreMedioPago(id)
  return <EtiquetaTarjeta color={color} texto={nombreCortoMedioPago(id)} chico={false} />
}
