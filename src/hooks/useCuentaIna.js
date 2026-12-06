import { addDoc, collection, deleteDoc, doc, onSnapshot } from "firebase/firestore"
import { useEffect, useState } from "react"
import { leerMeses } from "@/hooks/useAnio"
import { guardarSinTrabar } from "@/lib/conexion"
import { esMovimientoMostrable, mesDeInicio } from "@/lib/cuentaIna"
import { db } from "@/lib/firebase"
import { mesAnterior, mesesEntre, moverMes } from "@/lib/fechas"
import { resumenConPersona } from "@/lib/repartos"

function referenciaCuenta(uid) {
  return collection(db, "usuarios", uid, "cuentaIna")
}

// Los movimientos de la cuenta con Ina (saldo inicial y pagos), en tiempo real
export function useMovimientosIna(uid) {
  const [datos, setDatos] = useState({ movimientos: [], cargando: true, error: null })

  useEffect(() => {
    return onSnapshot(
      referenciaCuenta(uid),
      (resultado) => {
        const todos = resultado.docs.map((documento) => ({ id: documento.id, ...documento.data() }))
        const mostrables = todos.filter(esMovimientoMostrable)
        if (mostrables.length < todos.length) {
          console.warn("useMovimientosIna: se ignoraron movimientos mal formados", todos.filter((m) => !esMovimientoMostrable(m)))
        }
        setDatos({ movimientos: mostrables, cargando: false, error: null })
      },
      (errorFirestore) => {
        console.error("useMovimientosIna:", errorFirestore.code, errorFirestore.message)
        setDatos({ movimientos: [], cargando: false, error: "No se pudo leer la cuenta con Ina. Revisá tu conexión y recargá la página." })
      }
    )
  }, [uid])

  return datos
}

// El saldo del mes con Ina de los meses que van desde "desde" hasta "hasta" (los dos incluidos):
// [{ mesId, saldo }]. Se lee una sola vez (son meses ya cerrados, como en el resumen anual).
// Si "desde" es después de "hasta", no hay nada que leer.
export function useSaldosAnteriores(uid, desde, hasta) {
  const clave = desde && hasta ? `${desde}..${hasta}` : null
  const [datos, setDatos] = useState({ clave: null, meses: [] })
  const [error, setError] = useState(null)
  const cantidad = clave ? mesesEntre(desde, hasta) + 1 : 0

  useEffect(() => {
    if (cantidad <= 0) return
    let vigente = true
    const ids = Array.from({ length: cantidad }, (_, i) => moverMes(desde, i))
    leerMeses(uid, ids)
      .then((meses) => {
        if (!vigente) return
        const saldos = meses.map(({ mesId, mes, items }) => ({
          mesId,
          saldo: mes ? resumenConPersona({ items, persona: "ina", dolarDelMes: mes.dolarTarjeta }).saldo : 0,
        }))
        setDatos({ clave, meses: saldos })
        setError(null)
      })
      .catch((errorFirestore) => {
        console.error("useSaldosAnteriores:", errorFirestore.code, errorFirestore.message)
        if (vigente) setError("No se pudieron leer los meses anteriores. Revisá tu conexión y recargá la página.")
      })
    return () => {
      vigente = false
    }
  }, [uid, desde, cantidad, clave])

  if (cantidad <= 0) return { meses: [], cargando: false, error: null }
  return { meses: datos.clave === clave ? datos.meses : [], cargando: !error && datos.clave !== clave, error }
}

// Para la pantalla: los movimientos y los saldos de los meses desde el inicio de la cuenta
// hasta el anterior al que se mira. El mes que se mira lo suma la pantalla (lo tiene en vivo).
export function useCuentaIna(uid, mesId) {
  const { movimientos, cargando: cargandoMovimientos, error: errorMovimientos } = useMovimientosIna(uid)
  const inicio = mesDeInicio(movimientos)
  const anteriores = useSaldosAnteriores(uid, inicio, inicio ? mesAnterior(mesId) : null)
  return {
    movimientos,
    mesesAnteriores: anteriores.meses,
    cargando: cargandoMovimientos || anteriores.cargando,
    error: errorMovimientos ?? anteriores.error,
  }
}

// "pago" es lo que devuelve prepararPago, ya validado. Si falla, el error lo maneja la pantalla.
export function registrarPagoIna(uid, pago) {
  return guardarSinTrabar(addDoc(referenciaCuenta(uid), pago))
}

export function borrarMovimientoIna(uid, id) {
  return guardarSinTrabar(deleteDoc(doc(referenciaCuenta(uid), id)))
}
