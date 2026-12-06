import { useEffect, useState } from "react"
import { leerMeses } from "@/hooks/useAnio"
import { mesesDelSemestre } from "@/lib/aguinaldo"

// Lee los 5 meses anteriores del semestre que termina en mesId (para el aguinaldo de Aldana).
// El mes mismo no se lee acá: la pantalla del mes ya lo tiene en tiempo real.
// Solo lee si "activo" (junio o diciembre): los otros meses no gastan lecturas.
// Devuelve { meses: [{ mesId, mes, items }], cargando }. Si falla, devuelve meses vacíos
// (el aviso del aguinaldo es una ayuda: no vale la pena mostrar un error por eso).
export function useSemestre(uid, mesId, activo) {
  const [datos, setDatos] = useState({ mesId: null, meses: [] })

  useEffect(() => {
    if (!activo) return
    let vigente = true
    leerMeses(uid, mesesDelSemestre(mesId).slice(0, 5))
      .then((meses) => {
        if (vigente) setDatos({ mesId, meses })
      })
      .catch((errorFirestore) => {
        console.error("useSemestre:", errorFirestore.code, errorFirestore.message)
        if (vigente) setDatos({ mesId, meses: [] })
      })
    return () => {
      vigente = false
    }
  }, [uid, mesId, activo])

  return { meses: datos.mesId === mesId ? datos.meses : [], cargando: activo && datos.mesId !== mesId }
}
