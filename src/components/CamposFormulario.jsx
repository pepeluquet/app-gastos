import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

// Piezas que comparten los formularios (gastos fijos y compras en cuotas)

// El <select> del navegador, con el mismo aspecto que los Input de shadcn.
// En el celular abre el selector propio del teléfono, que es el más cómodo.
export function Selector({ className, children, ...props }) {
  return (
    <select
      className={cn(
        "h-8 w-full rounded-lg border border-input bg-transparent px-2 text-base outline-none md:text-sm",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}

// Un campo con su etiqueta y, si hay, su mensaje de error debajo
export function Campo({ id, etiqueta, error, className, children }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>{etiqueta}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
