// Trae de internet la cotización del dólar oficial (venta): lo que cuesta comprar dólares en el banco.
// La da dolarapi.com, gratis y sin clave. Solo se usa para completar el formulario del dólar
// de tarjeta: el valor recién se guarda cuando Pepe toca "Guardar".

export const URL_DOLAR_OFICIAL = "https://dolarapi.com/v1/dolares/oficial"

// Lo que responde el servicio → { centavos, fecha } (1645 → 164500; fecha "AAAA-MM-DD"),
// o null si la respuesta no trae un valor de venta que sirva.
export function leerCotizacion(respuesta) {
  const venta = respuesta?.venta
  if (typeof venta !== "number" || !Number.isFinite(venta) || venta <= 0) return null
  const fecha = typeof respuesta.fechaActualizacion === "string" ? respuesta.fechaActualizacion.slice(0, 10) : null
  return { centavos: Math.round(venta * 100), fecha: /^\d{4}-\d{2}-\d{2}$/.test(fecha ?? "") ? fecha : null }
}

// Pide la cotización. Si no hay conexión o la respuesta no sirve, lanza un error
// (la pantalla muestra un mensaje). "pedir" es fetch; los tests le pasan uno de mentira.
export async function traerDolarOficial(pedir = fetch) {
  const respuesta = await pedir(URL_DOLAR_OFICIAL)
  if (!respuesta.ok) throw new Error(`dolarapi respondió ${respuesta.status}`)
  const cotizacion = leerCotizacion(await respuesta.json())
  if (!cotizacion) throw new Error("dolarapi no trajo el valor de venta")
  return cotizacion
}
