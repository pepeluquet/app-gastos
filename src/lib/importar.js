import { totalesDelMes } from "@/lib/anual"
import { textoACentavos } from "@/lib/dinero"
import { esMesValido } from "@/lib/fechas"
import { esTarjeta } from "@/lib/mes"

// Importar el historial desde la planilla "Control de cuentas" (Etapa 8).
// La planilla es libre: cada mes tiene bloques distintos y hay gastos repetidos y subtotales.
// Por eso el trabajo se divide en dos:
//   1. Elegir a mano, de cada pestaña, qué renglones son gastos reales (sin repetidos):
//      queda una lista de "renglones" con el texto tal cual está en la planilla.
//   2. Este archivo convierte esos renglones en gastos de la app, ya pagados.
//
// Un renglón es { nombre, monto, medio, vence?, cuota?, reparto?, pagaQuien?, categoria? }:
//   nombre: como está en la planilla ("servicoop sauco");
//   monto:  el texto de la celda (" $  136.192,93 ");
//   medio:  "mp", "bbva", "tarjeta-bbva" o "tarjeta-mp";
//   vence:  el texto del vencimiento ("10-nov", "29/5/26"); en las tarjetas, el del resumen;
//   cuota:  "C.10/12" o "2 de 3", solo en compras en cuotas;
//   reparto: para cambiar el de la regla en ese mes (ej. Internet con otro monto fijo);
//            null quiere decir "este no se reparte", aunque la regla diga otra cosa;
//   pagaQuien: "ina" o "mauri" si lo pagó otra persona (no se suma a mis gastos);
//   categoria: para cambiar la de la regla.

// Los montos de la planilla vienen como " $  4.623,02 ", "-$  4.325,54 " o " $  -   " (cero).
// Devuelve centavos (negativos si tienen "-") o null si la celda no es un monto.
export function textoAMonto(texto) {
  if (typeof texto !== "string") return null
  const limpio = texto.replace(/\s+/g, "")
  if (limpio === "") return null
  const negativo = limpio.startsWith("-")
  const sinSigno = limpio.replace(/^-/, "").replace(/^\$/, "")
  if (sinSigno === "-") return 0
  const centavos = textoACentavos(sinSigno)
  if (centavos === null) return null
  return negativo ? -centavos : centavos
}

// "C.10/12" o "2 de 3" → { cuota: 10, cuotas: 12 }; cualquier otra cosa → null
export function leerCuota(texto) {
  const partes = /^\s*(?:C\.\s*(\d+)\s*\/\s*(\d+)|(\d+)\s+de\s+(\d+))\s*$/i.exec(texto ?? "")
  if (!partes) return null
  const cuota = Number(partes[1] ?? partes[3])
  const cuotas = Number(partes[2] ?? partes[4])
  if (cuota < 1 || cuota > cuotas) return null
  return { cuota, cuotas }
}

// El día del vencimiento: "11-nov" → 11, "29/5/26" → 29. Un mes suelto ("noviembre") → null.
export function leerDia(texto) {
  const partes = /^\s*(\d{1,2})\s*[-/]/.exec(texto ?? "")
  if (!partes) return null
  const dia = Number(partes[1])
  return dia >= 1 && dia <= 31 ? dia : null
}

const MEDIOS = {
  mp: "cuenta-mp",
  bbva: "cuenta-bbva",
  "tarjeta-bbva": "tarjeta-bbva",
  "tarjeta-mp": "tarjeta-mp",
}

// Sin acentos y en minúsculas, para comparar nombres ("Autocrédito" = "autocredito")
function normalizar(texto) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
}

// Las reglas de CLAUDE.md, por nombre. La primera que coincide gana, así que
// las más específicas van primero ("patente kicks" antes que "patente").
const REGLAS = [
  { busca: ["sauco"], categoria: "Servicios", casa: "sauco", reparto: { persona: "mauri", porcentaje: 100 } },
  { busca: ["duraznillo"], categoria: "Servicios", casa: "duraznillo", reparto: { persona: "ina", porcentaje: 50 } },
  { busca: ["netflix", "prime"], categoria: "Suscripciones", reparto: { persona: "mauri", porcentaje: 50 } },
  { busca: ["spotify", "microsoft", "office", "claude", "meli"], categoria: "Suscripciones" },
  { busca: ["aldana"], categoria: "Casa", reparto: { persona: "ina", porcentaje: 50 } },
  { busca: ["la huella"], categoria: "Casa", reparto: { persona: "ina", porcentaje: 50 } },
  { busca: ["internet"], categoria: "Servicios", reparto: { persona: "ina", monto: 1500000 } },
  { busca: ["claro"], categoria: "Servicios" },
  { busca: ["kicks"], categoria: "Auto", reparto: { persona: "ina", porcentaje: 50 } },
  { busca: ["suran", "autocredito", "patente", "combustible", "nafta", "seguro auto"], categoria: "Auto" },
  { busca: ["utn", "coderhouse", "gym", "avalian"], categoria: "Personal" },
  { busca: ["resumen tarjeta"], categoria: "Tarjetas" },
]

// La categoría, casa y reparto que le tocan a un gasto por su nombre.
// Si ninguna regla coincide, va a "Otros" sin reparto.
export function reglaDelGasto(nombre) {
  const buscado = normalizar(nombre)
  const regla = REGLAS.find(({ busca }) => busca.some((palabra) => buscado.includes(palabra)))
  if (!regla) return { categoria: "Otros" }
  const { busca: _busca, ...datos } = regla
  return datos
}

const LARGO_MAXIMO_NOMBRE = 60

// "NOTEBOOK - SMARTS" en cuota 10 de 12 → "NOTEBOOK - SMARTS (cuota 10 de 12)".
// Lo importado no es una compra de la app (no tiene compraId), así que la cuota va en el nombre.
function nombreDelGasto(nombre, cuota) {
  const base = nombre.trim().replace(/\s+/g, " ")
  const sufijo = cuota ? ` (cuota ${cuota.cuota} de ${cuota.cuotas})` : ""
  return base.slice(0, LARGO_MAXIMO_NOMBRE - sufijo.length).trim() + sufijo
}

// Convierte un renglón en un gasto del mes, ya pagado.
// diasResumen da el vencimiento de lo que se pagó con tarjeta (vence con el resumen).
// Devuelve { item } o { omitido: motivo } si el renglón no se puede guardar.
export function convertirRenglon(renglon, diasResumen = {}) {
  const nombre = String(renglon.nombre ?? "").trim()
  if (!nombre) return { omitido: "no tiene nombre" }

  const monto = textoAMonto(renglon.monto)
  if (monto === null) return { omitido: "el monto no se entiende" }
  if (monto <= 0) return { omitido: monto === 0 ? "el monto es cero" : "el monto es negativo" }

  const medioPago = MEDIOS[normalizar(String(renglon.medio ?? ""))]
  if (!medioPago) return { omitido: "no dice con qué se pagó" }

  const vence = esTarjeta(medioPago) ? (diasResumen[medioPago] ?? null) : leerDia(renglon.vence)
  if (vence === null) return { omitido: "no tiene día de vencimiento" }

  const regla = reglaDelGasto(nombre)
  // "reparto" en el renglón gana aunque sea null (así se puede sacar el de la regla)
  const reparto = "reparto" in renglon ? renglon.reparto : regla.reparto
  const categoria = renglon.categoria ?? regla.categoria
  return {
    item: {
      origen: "manual",
      nombre: nombreDelGasto(nombre, leerCuota(renglon.cuota)),
      categoria,
      moneda: "ARS", // la planilla tiene lo que se cobró en pesos, también para los dólares
      montoEstimado: monto,
      montoReal: monto,
      vence,
      medioPago,
      pagado: true,
      ...(regla.casa ? { casa: regla.casa } : {}),
      ...(renglon.pagaQuien ? { pagaQuien: renglon.pagaQuien } : {}),
      ...(reparto ? { reparto } : {}),
    },
  }
}

// Convierte un mes entero de la planilla en los datos para guardar: { mes, items, omitidos }.
//   resumenes: { "tarjeta-bbva": "11-nov", "tarjeta-mp": "10-nov" } (vencimiento de cada resumen);
//   cobros:    [{ nombre, persona, monto: texto }] (ej. el alquiler de Mauri de ese mes).
// Los meses importados ya pasaron: todo queda pagado y lo de Mauri, cobrado.
// No se guarda dólar del mes: los gastos importados ya están en pesos.
export function convertirMes({ renglones, resumenes = {}, cobros = [] }) {
  const diasResumen = {}
  for (const [tarjeta, texto] of Object.entries(resumenes)) {
    const dia = leerDia(texto)
    if (esTarjeta(tarjeta) && dia !== null) diasResumen[tarjeta] = dia
  }

  const items = []
  const omitidos = []
  for (const renglon of renglones) {
    const resultado = convertirRenglon(renglon, diasResumen)
    if (resultado.item) items.push(resultado.item)
    else omitidos.push({ nombre: renglon.nombre, monto: renglon.monto, motivo: resultado.omitido })
  }

  return {
    mes: {
      dolarTarjeta: null,
      diasResumen,
      cobros: cobros
        .map(({ nombre, persona, monto }) => ({ nombre, persona, monto: textoAMonto(monto) }))
        .filter(({ monto }) => monto > 0),
      cobradoMauri: true,
    },
    items,
    omitidos,
  }
}

// Prepara todos los meses de los archivos de importacion/ para mostrarlos y guardarlos:
// [{ mesId, mes, items, omitidos, total }], del más viejo al más nuevo.
// total es lo que salió de mi bolsillo ese mes (como en el resumen anual).
export function prepararImportacion(meses) {
  return Object.entries(meses)
    .filter(([mesId]) => esMesValido(mesId))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mesId, datos]) => {
      const { mes, items, omitidos } = convertirMes(datos)
      return { mesId, mes, items, omitidos, total: totalesDelMes(items, null).total }
    })
}
