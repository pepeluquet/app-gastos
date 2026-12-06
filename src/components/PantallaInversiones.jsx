import { Plus } from "lucide-react"
import { Link } from "react-router"
import { GraficoFondo } from "@/components/GraficoFondo"
import { buttonVariants } from "@/components/ui/button"
import { useInversiones } from "@/hooks/useInversiones"
import { formatearPesos } from "@/lib/dinero"
import { formatearFecha, resumenInversiones } from "@/lib/inversiones"
import { cn } from "@/lib/utils"

// "+ $ 8.000,00" en verde o "− $ 2.000,00" en rojo: si el fondo ganó o perdió
function Ganancia({ centavos, porcentaje, className }) {
  const signo = centavos < 0 ? "−" : "+"
  return (
    <span className={cn("tabular-nums", centavos < 0 ? "text-destructive" : "text-primary", className)}>
      {/* Cada parte entera en su renglón: puede cortar entre el monto y el porcentaje, nunca adentro */}
      <span className="whitespace-nowrap">
        {signo} {formatearPesos(Math.abs(centavos))}
      </span>
      {porcentaje !== null && porcentaje !== undefined && (
        <>
          {" "}
          <span className="whitespace-nowrap">
            ({signo}
            {Math.abs(porcentaje).toLocaleString("es-AR")} %)
          </span>
        </>
      )}
    </span>
  )
}

// Saldo, aportado y ganancia: arriba de todo (los dos fondos juntos) y en cada fondo
function Datos({ saldo, aportado, ganancia, porcentaje }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      <div className="col-span-2 sm:col-span-1">
        <p className="text-sm text-muted-foreground">Saldo</p>
        <p className="text-2xl font-semibold tabular-nums">{formatearPesos(saldo)}</p>
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Aportado</p>
        <p className="text-lg font-medium tabular-nums">{formatearPesos(aportado)}</p>
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Ganancia</p>
        <p className="text-lg font-medium">
          <Ganancia centavos={ganancia} porcentaje={porcentaje} />
        </p>
      </div>
    </div>
  )
}

// Una carga: fecha, aporte y saldo de ese día, y lo que rindió desde la anterior. Tocarla la edita.
function FilaCarga({ carga }) {
  return (
    <li>
      <Link to={`/inversiones/${carga.id}`} className="flex justify-between gap-3 px-4 py-3 hover:bg-muted/50">
        <div className="min-w-0">
          <p className="font-medium tabular-nums">{formatearFecha(carga.fecha)}</p>
          <p className="text-sm text-muted-foreground">
            {carga.aporte > 0 ? `Aporte ${formatearPesos(carga.aporte)}` : "Sin aporte"}
          </p>
        </div>
        <div className="text-right">
          <p className="font-medium whitespace-nowrap tabular-nums">{formatearPesos(carga.saldo)}</p>
          {carga.rendimiento !== null && (
            <p className="text-sm whitespace-nowrap">
              <Ganancia centavos={carga.rendimiento} />
            </p>
          )}
        </div>
      </Link>
    </li>
  )
}

function TarjetaFondo({ fondo }) {
  return (
    <section className="mt-6 rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-3 p-4">
        <h2 className="text-lg font-semibold">{fondo.fondo}</h2>
        <Link to={`/inversiones/nueva?fondo=${fondo.fondo}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
          <Plus aria-hidden="true" />
          Cargar
        </Link>
      </div>
      {fondo.cargas.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-muted-foreground">Todavía no cargaste nada de {fondo.fondo}.</p>
      ) : (
        <>
          <div className="border-t p-4">
            <Datos {...fondo} />
            <GraficoFondo fondo={fondo.fondo} cargas={fondo.cargas} />
          </div>
          <ul className="divide-y border-t">
            {fondo.cargas.map((carga) => (
              <FilaCarga key={carga.id} carga={carga} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export function PantallaInversiones({ usuario }) {
  const { inversiones, cargando, error } = useInversiones(usuario.uid)
  const { fondos, total } = resumenInversiones(inversiones)

  let contenido
  if (cargando) {
    contenido = <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
  } else if (error) {
    contenido = (
      <p role="alert" className="mt-6 text-sm text-destructive">
        {error}
      </p>
    )
  } else {
    contenido = (
      <>
        {inversiones.length > 0 && (
          <section className="mt-6 rounded-lg border bg-card p-4">
            <h2 className="mb-3 text-sm font-medium text-muted-foreground">Los dos fondos</h2>
            <Datos {...total} />
          </section>
        )}
        {fondos.map((fondo) => (
          <TarjetaFondo key={fondo.fondo} fondo={fondo} />
        ))}
        <p className="mt-4 text-sm text-muted-foreground">
          Cada vez que aportás (o querés ver cómo va), cargá el aporte de ese día y el saldo total del fondo. La ganancia
          es el saldo menos todo lo que aportaste; debajo de cada saldo, lo que rindió desde la carga anterior.
        </p>
      </>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">Inversiones</h1>
      <p className="mt-1 text-sm text-muted-foreground">FIMA y Cocos: cuánto pusiste y cuánto ganaron.</p>
      {contenido}
    </div>
  )
}
