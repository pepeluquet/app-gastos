import { useEffect, useRef, useState } from "react"
import { formatearCompacto } from "@/lib/anual"
import { formatearPesos } from "@/lib/dinero"
import { formatearFecha, formatearFechaCorta, marcasDelRango, puntosDelGrafico } from "@/lib/inversiones"

// Gráfico de evolución de un fondo: el saldo (línea verde, con un punto por carga) y lo aportado
// (línea gris punteada). Las dos se dibujan rectas de una carga a la otra, así la distancia
// entre ellas es siempre la ganancia. Pasar el mouse o tocar el gráfico muestra los números de la carga más cercana.

const COLOR_SALDO = "#1E5E3A" // el verde de la app
const COLOR_APORTADO = "#8a8a8a" // gris: es la referencia, no lo principal
const ALTO = 180
const MARGEN = { arriba: 10, derecha: 12, abajo: 24, izquierda: 64 }

// El ancho real del gráfico (cambia con la pantalla): así las líneas y el texto no se deforman
function useAncho() {
  const ref = useRef(null)
  const [ancho, setAncho] = useState(0)
  useEffect(() => {
    const elemento = ref.current
    if (!elemento) return
    const observador = new ResizeObserver(([entrada]) => setAncho(Math.floor(entrada.contentRect.width)))
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])
  return [ref, ancho]
}

function Leyenda() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      <li className="flex items-center gap-1.5">
        <svg width="18" height="8" aria-hidden="true">
          <line x1="0" y1="4" x2="18" y2="4" stroke={COLOR_SALDO} strokeWidth="2" />
        </svg>
        Saldo
      </li>
      <li className="flex items-center gap-1.5">
        <svg width="18" height="8" aria-hidden="true">
          <line x1="0" y1="4" x2="18" y2="4" stroke={COLOR_APORTADO} strokeWidth="2" strokeDasharray="4 3" />
        </svg>
        Aportado
      </li>
    </ul>
  )
}

export function GraficoFondo({ fondo, cargas }) {
  const [ref, ancho] = useAncho()
  const [elegido, setElegido] = useState(null) // índice del punto que se está mirando
  const puntos = puntosDelGrafico(cargas)

  // Con una sola carga no hay evolución que mostrar
  if (puntos.length < 2) return null

  const valores = puntos.flatMap((punto) => [punto.saldo, punto.aportado])
  const marcas = marcasDelRango(Math.min(...valores), Math.max(...valores))
  const [abajo, arriba] = [marcas[0], marcas.at(-1)]
  const [primerDia, ultimoDia] = [puntos[0].dia, puntos.at(-1).dia]

  const anchoUtil = Math.max(ancho - MARGEN.izquierda - MARGEN.derecha, 1)
  const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo
  const x = (dia) => MARGEN.izquierda + (ultimoDia === primerDia ? anchoUtil / 2 : ((dia - primerDia) / (ultimoDia - primerDia)) * anchoUtil)
  const y = (monto) => MARGEN.arriba + (1 - (monto - abajo) / (arriba - abajo)) * altoUtil

  // "M" arranca la línea en el primer punto y cada "L" la lleva hasta el siguiente
  const linea = (campo) => puntos.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.dia)},${y(p[campo])}`).join(" ")
  const lineaSaldo = linea("saldo")
  const lineaAportado = linea("aportado")

  // El punto más cercano a donde está el mouse o el dedo (en horizontal)
  function elegirCercano(evento) {
    const caja = evento.currentTarget.getBoundingClientRect()
    const posicion = evento.clientX - caja.left
    let mejor = 0
    puntos.forEach((p, i) => {
      if (Math.abs(x(p.dia) - posicion) < Math.abs(x(puntos[mejor].dia) - posicion)) mejor = i
    })
    setElegido(mejor)
  }

  const punto = elegido === null ? null : puntos[elegido]
  // El cartelito va a la derecha del punto, o a la izquierda si no entra
  const cartelALaIzquierda = punto && x(punto.dia) > ancho - 190

  return (
    <div className="mt-4">
      <Leyenda />
      <div ref={ref} className="relative mt-2" style={{ height: ALTO }}>
        {ancho > 0 && (
          <svg
            width={ancho}
            height={ALTO}
            role="img"
            aria-label={`Evolución de ${fondo}: de ${formatearPesos(puntos[0].saldo)} el ${formatearFecha(puntos[0].fecha)} a ${formatearPesos(puntos.at(-1).saldo)} el ${formatearFecha(puntos.at(-1).fecha)}`}
            className="touch-pan-y"
            onPointerMove={elegirCercano}
            onPointerDown={elegirCercano}
            onPointerLeave={() => setElegido(null)}
          >
            {/* Líneas de fondo finitas y claras, con su monto a la izquierda */}
            {marcas.map((marca) => (
              <g key={marca}>
                <line x1={MARGEN.izquierda} x2={ancho - MARGEN.derecha} y1={y(marca)} y2={y(marca)} stroke="#e7e7e7" />
                <text
                  x={MARGEN.izquierda - 8}
                  y={y(marca)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-muted-foreground text-xs tabular-nums"
                >
                  {formatearCompacto(marca)}
                </text>
              </g>
            ))}

            {/* Fechas: la primera y la última */}
            {[puntos[0], puntos.at(-1)].map((p, i) => (
              <text
                key={p.fecha + i}
                x={x(p.dia)}
                y={ALTO - 6}
                textAnchor={i === 0 ? "start" : "end"}
                className="fill-muted-foreground text-xs tabular-nums"
              >
                {formatearFechaCorta(p.fecha)}
              </text>
            ))}

            {/* La línea vertical del punto elegido */}
            {punto && (
              <line x1={x(punto.dia)} x2={x(punto.dia)} y1={MARGEN.arriba} y2={ALTO - MARGEN.abajo} stroke="#c2c2c2" />
            )}

            <path d={lineaAportado} fill="none" stroke={COLOR_APORTADO} strokeWidth="2" strokeDasharray="4 3" />
            <path d={lineaSaldo} fill="none" stroke={COLOR_SALDO} strokeWidth="2" strokeLinejoin="round" />
            {/* Un punto por carga, con un borde del color del fondo para que se despegue de las líneas */}
            {puntos.map((p, i) => (
              <circle
                key={p.id ?? i}
                cx={x(p.dia)}
                cy={y(p.saldo)}
                r={i === elegido ? 5 : 4}
                fill={COLOR_SALDO}
                stroke="white"
                strokeWidth="2"
              />
            ))}
          </svg>
        )}

        {punto && (
          <div
            className="pointer-events-none absolute top-0 w-44 rounded-md border bg-card p-2 text-xs shadow-sm"
            style={
              cartelALaIzquierda
                ? { right: ancho - x(punto.dia) + 10 }
                : { left: x(punto.dia) + 10 }
            }
          >
            <p className="font-medium">{formatearFecha(punto.fecha)}</p>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-2 tabular-nums">
              <dt className="text-muted-foreground">Saldo</dt>
              <dd className="text-right">{formatearPesos(punto.saldo)}</dd>
              <dt className="text-muted-foreground">Aportado</dt>
              <dd className="text-right">{formatearPesos(punto.aportado)}</dd>
              <dt className="text-muted-foreground">Ganancia</dt>
              <dd className={punto.ganancia < 0 ? "text-right text-destructive" : "text-right text-primary"}>
                {punto.ganancia < 0 ? "−" : "+"} {formatearPesos(Math.abs(punto.ganancia))}
              </dd>
            </dl>
          </div>
        )}
      </div>
    </div>
  )
}
