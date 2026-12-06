import { collection, documentId, getDocs, query, where } from "firebase/firestore"
import { useEffect, useState } from "react"
import { mesesDelAnio } from "@/lib/anual"
import { db } from "@/lib/firebase"
import { esItemMostrable } from "@/lib/mes"

// Lee los 12 meses de un año con sus gastos: [{ mesId, mes, items }] (mes = null si no se armó).
// Se lee una sola vez al entrar (no en tiempo real): es un resumen para mirar, y así
// son pocas lecturas: una consulta por los meses del año y una por cada mes que existe.
export function useAnio(uid, anio) {
  // Guardamos de qué año son los datos: al cambiar de año no se mezclan con los del anterior
  const [datos, setDatos] = useState({ anio: null, meses: [] })
  const [error, setError] = useState(null)

  useEffect(() => {
    let vigente = true // si se cambia de año antes de que termine, se descarta lo viejo
    async function leer() {
      const ids = mesesDelAnio(anio)
      const coleccionMeses = collection(db, "usuarios", uid, "meses")
      // Los ids de los meses son "AAAA-MM": se ordenan como texto, así alcanza un rango
      const consulta = query(coleccionMeses, where(documentId(), ">=", ids[0]), where(documentId(), "<=", ids[11]))
      const existentes = new Map((await getDocs(consulta)).docs.map((documento) => [documento.id, documento.data()]))

      const meses = await Promise.all(
        ids.map(async (mesId) => {
          const mes = existentes.get(mesId) ?? null
          if (!mes) return { mesId, mes: null, items: [] }
          const resultado = await getDocs(collection(coleccionMeses, mesId, "items"))
          const items = resultado.docs.map((documento) => ({ id: documento.id, ...documento.data() })).filter(esItemMostrable)
          return { mesId, mes, items }
        })
      )
      if (vigente) {
        setDatos({ anio, meses })
        setError(null)
      }
    }
    leer().catch((errorFirestore) => {
      console.error("useAnio:", errorFirestore.code, errorFirestore.message)
      if (vigente) setError("No se pudo leer el año. Revisá tu conexión y recargá la página.")
    })
    return () => {
      vigente = false
    }
  }, [uid, anio])

  return {
    meses: datos.anio === anio ? datos.meses : [],
    cargando: !error && datos.anio !== anio,
    error,
  }
}
