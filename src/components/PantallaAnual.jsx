import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, useParams } from "react-router"
import { buttonVariants } from "@/components/ui/button"
import { useAnio } from "@/hooks/useAnio"
import { formatearCompacto, marcasDelEje, mayorTotalMensual, MESES_CORTOS, resumenAnual } from "@/lib/anual"
import { colorDeCategoria } from "@/lib/coloresCategorias"
import { formatearDolares, formatearPesos } from "@/lib/dinero"
import { direccionDelMes } from "@/lib/direcciones"
import { mesActual, nombreMes } from "@/lib/fechas"
import { cn } from "@/lib/utils"

const ALTO_GRAFICO = 220 // px del área de barras

function anioActual() {
  return Number(mesActual().slice(0, 4))
}

function direccionDelAnio(anio) {
  return anio === anioActual() ? "/anual" : `/anual/${anio}`
}

function EncabezadoAnio({ anio }) {
  const claseFlecha = buttonVariants({ variant: "ghost", size: "icon" })
  const hoy = anioActual()
  return (
    <div className="flex items-center gap-1">
      <Link to={direccionDelAnio(anio - 1)} className={claseFlecha} aria-label={`Ir a ${anio - 1}`}>
        <ChevronLeft aria-hidden="true" />
      </Link>
      <h1 className="min-w-0 flex-1 text-center text-2xl font-semibold sm:flex-none">
        <span className="block text-sm font-normal text-muted-foreground">Resumen anual </span>
        {anio}
      </h1>
      <Link to={direccionDelAnio(anio + 1)} className={claseFlecha} aria-label={`Ir a ${anio + 1}`}>
        <ChevronRight aria-hidden="true" />
      </Link>
      {anio !== hoy && (
        <Link to="/anual" className="ml-2 hidden text-sm text-primary underline underline-offset-4 sm:inline">
          Volver a {hoy}
        </Link>
      )}
    </div>
  )
}

// El cuadradito de color al lado de un nombre (el texto nunca va en el color de la serie)
function Muestra({ categoria }) {
  return (
    <span
      className="inline-block size-3 shrink-0 rounded-[3px]"
      style={{ backgroundColor: colorDeCategoria(categoria) }}
      aria-hidden="true"
    />
  )
}

function Leyenda({ categorias }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {categorias.map((categoria) => (
        <li key={categoria} className="flex items-center gap-1.5">
          <Muestra categoria={categoria} />
          {categoria}
        </li>
      ))}
    </ul>
  )
}

// Barras apiladas: una columna por mes, partida por categoría (en el orden de la leyenda,
// la primera abajo). Pasar el mouse o tocar una columna la elige y muestra su detalle abajo.
function Grafico({ resumen, seleccionado, onElegir }) {
  const marcas = marcasDelEje(mayorTotalMensual(resumen))
  const tope = marcas.at(-1) || 1

  return (
    <div className="flex gap-2">
      {/* Eje vertical: montos redondos. Cada número queda a la altura de su línea */}
      <div className="relative w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums" style={{ height: ALTO_GRAFICO }}>
        {marcas.map((marca) => (
          <span key={marca} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(marca / tope) * 100}%` }}>
            {formatearCompacto(marca)}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div className="relative" style={{ height: ALTO_GRAFICO }}>
          {/* Líneas de fondo (finitas y claras); la del 0 es la base, un poco más marcada */}
          {marcas.map((marca) => (
            <div
              key={marca}
              className={cn("absolute inset-x-0 border-t", marca === 0 ? "border-[#c2c2c2]" : "border-[#e7e7e7]")}
              style={{ bottom: `${(marca / tope) * 100}%` }}
              aria-hidden="true"
            />
          ))}

          <div className="absolute inset-0 flex items-end justify-between gap-1">
            {resumen.meses.map((mes) => {
              const elegido = mes.mesId === seleccionado
              // De abajo hacia arriba en el orden de las categorías; las que dan 0 no se dibujan
              const partes = resumen.categorias.filter((categoria) => mes.porCategoria[categoria] > 0)
              return (
                <button
                  key={mes.mesId}
                  type="button"
                  onMouseEnter={() => onElegir(mes.mesId)}
                  onFocus={() => onElegir(mes.mesId)}
                  onClick={() => onElegir(mes.mesId)}
                  aria-pressed={elegido}
                  aria-label={`${nombreMes(mes.mesId)}: ${mes.existe ? formatearPesos(mes.total) : "sin armar"}`}
                  // Todo el alto de la columna sirve para elegirla (más fácil que apuntarle a la barra)
                  className="group flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end rounded-md outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {mes.total > 0 && (
                    <span
                      // flex-col-reverse: la primera categoría queda abajo. El espacio de 2 px entre partes
                      // las separa sin bordes; la de arriba lleva las puntas redondeadas
                      className={cn(
                        "flex w-full max-w-9 flex-col-reverse gap-[2px] overflow-hidden rounded-t-[4px] transition-opacity",
                        seleccionado && !elegido && "opacity-45"
                      )}
                      style={{ height: `${(mes.total / tope) * 100}%` }}
                    >
                      {partes.map((categoria) => (
                        <span
                          key={categoria}
                          className="block w-full shrink-0"
                          style={{
                            backgroundColor: colorDeCategoria(categoria),
                            // Con el espacio entre partes, la altura se reparte con flex-grow
                            flexGrow: mes.porCategoria[categoria],
                            flexBasis: 0,
                            minHeight: 1,
                          }}
                        />
                      ))}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Eje horizontal: los meses. En el celular, la inicial; desde sm, la abreviatura */}
        <div className="mt-1 flex justify-between gap-1 text-xs text-muted-foreground">
          {resumen.meses.map((mes, indice) => (
            <span
              key={mes.mesId}
              className={cn("min-w-0 flex-1 text-center", mes.mesId === seleccionado && "font-semibold text-foreground")}
            >
              <span className="sm:hidden">{MESES_CORTOS[indice][0]}</span>
              <span className="hidden sm:inline">{MESES_CORTOS[indice]}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

// El detalle del mes elegido: total y cada categoría (con su nombre y su monto)
function DetalleDelMes({ resumen, mesId }) {
  const mes = resumen.meses.find((m) => m.mesId === mesId)
  if (!mes) return null
  const partes = resumen.categorias
    .filter((categoria) => mes.porCategoria[categoria] > 0)
    .sort((a, b) => mes.porCategoria[b] - mes.porCategoria[a])

  return (
    <div className="mt-4 rounded-lg border bg-muted/30 p-4" aria-live="polite">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium">{nombreMes(mes.mesId)}</p>
        {mes.existe && (
          <Link to={direccionDelMes(mes.mesId)} className="text-sm text-primary underline underline-offset-4">
            Ver el mes
          </Link>
        )}
      </div>
      {!mes.existe ? (
        <p className="mt-1 text-sm text-muted-foreground">Este mes no está armado.</p>
      ) : (
        <>
          <p className="text-xl font-semibold">{formatearPesos(mes.total)}</p>
          {mes.sinConvertir > 0 && (
            <p className="text-sm text-amber-700">
              + {formatearDolares(mes.sinConvertir)} sin sumar: este mes no tiene dólar de tarjeta.
            </p>
          )}
          <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {partes.map((categoria) => (
              <li key={categoria} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5">
                  <Muestra categoria={categoria} />
                  {categoria}
                </span>
                <span className="tabular-nums">{formatearPesos(mes.porCategoria[categoria])}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

// Desde pantallas medianas: la tabla completa, categorías × meses, con los montos exactos.
// Si no entra a lo ancho, se desliza de costado y la columna de categorías queda fija.
// Cada mes armado del encabezado es un enlace a ese mes.
// Columnas: desde el primer mes armado hasta el último (los de antes y después estarían vacíos).
function TablaAnual({ resumen }) {
  const primero = resumen.meses.findIndex((mes) => mes.existe)
  const ultimo = resumen.meses.findLastIndex((mes) => mes.existe)
  const meses = resumen.meses.map((mes, indice) => ({ ...mes, corto: MESES_CORTOS[indice] })).slice(primero, ultimo + 1)
  const celda = "px-3 py-2 text-right whitespace-nowrap tabular-nums"
  const primeraColumna = "sticky left-0 bg-card px-3 py-2 text-left whitespace-nowrap"
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full text-sm">
        <caption className="sr-only">Gasto por categoría y por mes, en pesos</caption>
        <thead className="text-muted-foreground">
          <tr className="border-b">
            <th scope="col" className={cn(primeraColumna, "font-medium")}>
              Categoría
            </th>
            {meses.map((mes) => (
              <th key={mes.mesId} scope="col" className={cn(celda, "font-medium")}>
                {mes.existe ? (
                  <Link to={direccionDelMes(mes.mesId)} className="hover:text-foreground hover:underline">
                    {mes.corto}
                  </Link>
                ) : (
                  mes.corto
                )}
              </th>
            ))}
            <th scope="col" className={cn(celda, "font-medium text-foreground")}>
              Año
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {resumen.categorias.map((categoria) => (
            <tr key={categoria}>
              <th scope="row" className={cn(primeraColumna, "font-normal")}>
                <span className="flex items-center gap-1.5">
                  <Muestra categoria={categoria} />
                  {categoria}
                </span>
              </th>
              {meses.map((mes) => (
                <td key={mes.mesId} className={cn(celda, !mes.porCategoria[categoria] && "text-muted-foreground")}>
                  {/* Un mes sin armar dice "—"; uno armado sin gastos de esa categoría, "0" */}
                  {!mes.existe ? "—" : mes.porCategoria[categoria] ? formatearPesos(mes.porCategoria[categoria]) : "0"}
                </td>
              ))}
              <td className={cn(celda, "font-medium")}>{formatearPesos(resumen.porCategoria[categoria])}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 font-semibold">
            <th scope="row" className={primeraColumna}>
              Total
            </th>
            {meses.map((mes) => (
              <td key={mes.mesId} className={celda}>
                {mes.existe ? formatearPesos(mes.total) : "—"}
              </td>
            ))}
            <td className={celda}>{formatearPesos(resumen.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

// En el celular la tabla no entra: una lista con el total del año de cada categoría y qué parte
// del año es. El detalle de cada mes está en el gráfico (tocando una columna).
function ListaAnual({ resumen }) {
  return (
    <ul className="divide-y md:hidden">
      {resumen.categorias
        .map((categoria) => [categoria, resumen.porCategoria[categoria]])
        .sort(([, a], [, b]) => b - a)
        .map(([categoria, monto]) => (
          <li key={categoria} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="flex items-center gap-1.5">
              <Muestra categoria={categoria} />
              {categoria}
            </span>
            <span className="text-right">
              <span className="block tabular-nums">{formatearPesos(monto)}</span>
              <span className="block text-xs text-muted-foreground">
                {Math.round((monto / resumen.total) * 100)} % del año
              </span>
            </span>
          </li>
        ))}
    </ul>
  )
}

function Contenido({ meses, anio }) {
  const resumen = resumenAnual(meses)
  const armados = resumen.meses.filter((mes) => mes.existe)
  // Arranca elegido el mes de hoy si es de este año; si no, el último armado
  const porDefecto = resumen.meses.some((mes) => mes.mesId === mesActual()) ? mesActual() : armados.at(-1)?.mesId
  const [seleccionado, setSeleccionado] = useState(porDefecto)

  if (armados.length === 0) {
    return (
      <section className="mt-6 rounded-lg border bg-card p-6">
        <p className="font-medium">No hay meses armados en {anio}</p>
        <p className="mt-1 text-sm text-muted-foreground">El resumen anual sale de los gastos de cada mes.</p>
      </section>
    )
  }

  return (
    <>
      <section className="mt-6 rounded-lg border bg-card p-4">
        <p className="text-sm text-muted-foreground">Gastado en {anio}</p>
        <p className="text-3xl font-semibold">{formatearPesos(resumen.total)}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {armados.length === 1 ? "1 mes armado" : `${armados.length} meses armados`} · promedio{" "}
          {formatearPesos(Math.round(resumen.total / armados.length))} por mes
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Lo que pagaste vos (lo que pagan Ina o Mauri no cuenta). Monto real si ya está; si no, el estimado.
        </p>
        {resumen.sinConvertir > 0 && (
          <p className="mt-2 text-sm text-amber-700">
            Hay {formatearDolares(resumen.sinConvertir)} sin sumar: son de meses sin dólar de tarjeta.
          </p>
        )}
      </section>

      <section className="mt-4 rounded-lg border bg-card p-4">
        <h2 className="sr-only">Gasto por categoría, mes a mes</h2>
        <Leyenda categorias={resumen.categorias} />
        {/* mt-6: el número de arriba del eje sobresale un poco hacia arriba; así no pisa la leyenda */}
        <div className="mt-6">
          <Grafico resumen={resumen} seleccionado={seleccionado} onElegir={setSeleccionado} />
        </div>
        <DetalleDelMes resumen={resumen} mesId={seleccionado} />
      </section>

      <section className="mt-4 rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">Por categoría</h2>
        <TablaAnual resumen={resumen} />
        <ListaAnual resumen={resumen} />
      </section>
    </>
  )
}

// "/anual" muestra el año actual; "/anual/2026" ese año
export function PantallaAnual({ usuario }) {
  const { anio: anioDeLaDireccion } = useParams()
  const anio = anioDeLaDireccion ? Number(anioDeLaDireccion) : anioActual()
  const esValido = Number.isInteger(anio) && anio >= 2000 && anio <= 2100
  const { meses, cargando, error } = useAnio(usuario.uid, esValido ? anio : anioActual())

  if (!esValido) return <Navigate to="/anual" replace />

  let contenido
  if (cargando) contenido = <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
  else if (error) {
    contenido = (
      <p role="alert" className="mt-6 text-sm text-destructive">
        {error}
      </p>
    )
  } else {
    // key: al cambiar de año, el mes elegido arranca de nuevo
    contenido = <Contenido key={anio} meses={meses} anio={anio} />
  }

  return (
    <div>
      <EncabezadoAnio anio={anio} />
      {contenido}
    </div>
  )
}
