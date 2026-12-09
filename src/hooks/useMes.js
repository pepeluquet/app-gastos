import { addDoc, collection, deleteDoc, deleteField, doc, FieldPath, getDoc, onSnapshot, runTransaction, serverTimestamp, updateDoc, writeBatch } from "firebase/firestore"
import { gastoEnElResumenSiguiente, idEnElResumen, mesDelResumen } from "@/lib/pagoConTarjeta"
import { useEffect, useState } from "react"
import { db } from "@/lib/firebase"
import { mesAnterior } from "@/lib/fechas"
import { armarMes, esItemMostrable } from "@/lib/mes"
import { guardarSinTrabar } from "@/lib/conexion"
import { resumenParaGuardar } from "@/lib/resumenGeneral"

function referenciaMes(uid, mesId) {
  return doc(db, "usuarios", uid, "meses", mesId)
}

function referenciaItems(uid, mesId) {
  return collection(db, "usuarios", uid, "meses", mesId, "items")
}

// Lee en tiempo real un mes (ej. "2026-12") y sus gastos.
// "mes" es null si ese mes todavía no se armó.
export function useMes(uid, mesId) {
  // Guardamos para qué mes es cada dato: al cambiar de mes, los datos viejos no se mezclan con el nuevo
  const [datosMes, setDatosMes] = useState({ mesId: null, mes: null })
  const [datosItems, setDatosItems] = useState({ mesId: null, items: [] })
  const [error, setError] = useState(null)

  useEffect(() => {
    const avisarError = (errorFirestore) => {
      console.error("useMes:", errorFirestore.code, errorFirestore.message)
      setError("No se pudo leer el mes. Revisá tu conexión y recargá la página.")
    }

    const dejarDeEscucharMes = onSnapshot(
      referenciaMes(uid, mesId),
      (documento) => {
        setDatosMes({ mesId, mes: documento.exists() ? documento.data() : null })
        setError(null)
      },
      avisarError
    )

    const dejarDeEscucharItems = onSnapshot(
      referenciaItems(uid, mesId),
      (resultado) => {
        const todos = resultado.docs.map((documento) => ({ id: documento.id, ...documento.data() }))
        const mostrables = todos.filter(esItemMostrable)
        if (mostrables.length < todos.length) {
          console.warn("useMes: se ignoraron gastos mal formados", todos.filter((i) => !esItemMostrable(i)))
        }
        setDatosItems({ mesId, items: mostrables })
      },
      avisarError
    )

    return () => {
      dejarDeEscucharMes()
      dejarDeEscucharItems()
    }
  }, [uid, mesId])

  // Está cargando mientras alguno de los dos datos sea todavía de otro mes (o de ninguno)
  const cargando = !error && (datosMes.mesId !== mesId || datosItems.mesId !== mesId)

  return {
    mes: datosMes.mesId === mesId ? datosMes.mes : null,
    items: datosItems.mesId === mesId ? datosItems.items : [],
    cargando,
    error,
  }
}

export class MesYaArmadoError extends Error {}

// Arma el mes y lo guarda todo junto: el documento del mes y todos sus gastos.
// Es una transacción: o se guarda todo, o nada. Si el mes ya existe (por ejemplo,
// se tocó el botón dos veces, o se armó desde el celular) no guarda nada y avisa con
// MesYaArmadoError, así nunca se duplican los gastos.
//
// itemsMesAnterior, excluidos, compras, cuotasExcluidas, cobrosFijos y cobrosExcluidos vienen de la pantalla del preparador:
// los gastos del mes anterior que se usaron para proponer los estimados, los gastos fijos que se
// destildaron, las compras en cuotas y las cuotas que se destildaron (ids de compras).
// Se reciben de la pantalla (en vez de leerlos acá) para guardar exactamente lo que se vio
// en la lista. Además, una transacción no puede leer una colección entera, solo documentos.
export function armarYGuardarMes(
  uid,
  mesId,
  {
    gastosFijos,
    dolarTarjeta,
    itemsMesAnterior = [],
    excluidos = [],
    compras = [],
    cuotasExcluidas = [],
    cobrosFijos = [],
    cobrosExcluidos = [],
  }
) {
  return runTransaction(db, async (transaccion) => {
    const existente = await transaccion.get(referenciaMes(uid, mesId))
    if (existente.exists()) throw new MesYaArmadoError(`El mes ${mesId} ya estaba armado`)

    // Del mes anterior se copian los días de vencimiento de los resúmenes
    const anterior = await transaccion.get(referenciaMes(uid, mesAnterior(mesId)))
    const { mes, items } = armarMes({
      mesId,
      gastosFijos,
      dolarTarjeta,
      mesAnterior: anterior.exists() ? anterior.data() : null,
      itemsMesAnterior,
      excluidos,
      compras,
      cuotasExcluidas,
      cobrosFijos,
      cobrosExcluidos,
    })

    transaccion.set(referenciaMes(uid, mesId), { ...mes, creadoEl: serverTimestamp() })
    for (const { id, ...item } of items) {
      // doc() sin id le pide a Firestore un id nuevo para cada gasto. Los que pasan con tarjeta
      // del mes anterior traen id fijo (ver pagoConTarjeta.js).
      transaccion.set(id ? doc(referenciaItems(uid, mesId), id) : doc(referenciaItems(uid, mesId)), item)
    }
  })
}

// Guarda un mes importado de la planilla (ya convertido con importar.js), todo junto.
// Igual que al armar un mes: si ya existe no toca nada y avisa con MesYaArmadoError,
// así importar dos veces nunca duplica gastos ni pisa un mes armado en la app.
export function guardarMesImportado(uid, mesId, { mes, items }) {
  return runTransaction(db, async (transaccion) => {
    const existente = await transaccion.get(referenciaMes(uid, mesId))
    if (existente.exists()) throw new MesYaArmadoError(`El mes ${mesId} ya estaba armado`)
    transaccion.set(referenciaMes(uid, mesId), { ...mes, creadoEl: serverTimestamp() })
    for (const item of items) transaccion.set(doc(referenciaItems(uid, mesId)), item)
  })
}

// Cuáles de estos meses ya existen en la app (lectura única): devuelve un Set de ids
export async function mesesQueExisten(uid, mesIds) {
  const documentos = await Promise.all(mesIds.map((mesId) => getDoc(referenciaMes(uid, mesId))))
  return new Set(documentos.filter((documento) => documento.exists()).map((documento) => documento.id))
}

// ── Acciones sobre el mes ──────────────────────────────────────────────
// Reciben los cambios ya preparados por las funciones de src/lib/accionesMes.js.

// Pagar con tarjeta un gasto de cuenta (ver pagoConTarjeta.js), todo junto en una transacción:
// el gasto de este mes queda pagado con la tarjeta y, si el mes siguiente ya existe, el gasto
// entra a su resumen. Si el mes siguiente todavía no existe, lo agrega "Preparar mes siguiente".
export function pagarConTarjeta(uid, mesId, item, cambios) {
  const mesDelResumenId = mesDelResumen(mesId)
  return runTransaction(db, async (transaccion) => {
    const siguiente = await transaccion.get(referenciaMes(uid, mesDelResumenId))
    transaccion.update(doc(referenciaItems(uid, mesId), item.id), cambios)
    if (siguiente.exists()) {
      const gasto = gastoEnElResumenSiguiente({ ...item, ...cambios }, mesId)
      transaccion.set(doc(referenciaItems(uid, mesDelResumenId), idEnElResumen(item)), gasto)
    }
  })
}

// Deshacer el pago con tarjeta: el gasto vuelve a sin pagar (con su monto) y sale del resumen siguiente
export function deshacerPagoConTarjeta(uid, mesId, item) {
  return runTransaction(db, async (transaccion) => {
    transaccion.update(doc(referenciaItems(uid, mesId), item.id), { pagado: false, conTarjeta: deleteField() })
    transaccion.delete(doc(referenciaItems(uid, mesDelResumen(mesId)), idEnElResumen(item)))
  })
}

// Cambia campos de un gasto del mes (monto real, pagado)
export function actualizarItem(uid, mesId, itemId, cambios) {
  return guardarSinTrabar(updateDoc(doc(referenciaItems(uid, mesId), itemId), cambios))
}

// Agregar un gasto suelto sin formulario (ej. el aguinaldo sugerido). Desde el formulario se usa guardarGastoSuelto.
export function agregarItem(uid, mesId, item) {
  return guardarSinTrabar(addDoc(referenciaItems(uid, mesId), item))
}

export function borrarItem(uid, mesId, itemId) {
  return guardarSinTrabar(deleteDoc(doc(referenciaItems(uid, mesId), itemId)))
}

// Guardar un gasto suelto desde su formulario (itemId null = nuevo), en una transacción que además
// acomoda su copia en el resumen del mes siguiente (ver pagoConTarjeta.js): si tiene conTarjeta y
// ese mes ya existe, la crea o la actualiza; si ya no tiene conTarjeta, la saca.
// Si la copia ya estaba marcada pagada allá (se pagó el resumen), eso se respeta.
export function guardarGastoSuelto(uid, mesId, itemId, item) {
  const referencia = itemId ? doc(referenciaItems(uid, mesId), itemId) : doc(referenciaItems(uid, mesId))
  const mesSiguienteId = mesDelResumen(mesId)
  const copia = doc(referenciaItems(uid, mesSiguienteId), idEnElResumen({ id: referencia.id }))
  return runTransaction(db, async (transaccion) => {
    const siguiente = await transaccion.get(referenciaMes(uid, mesSiguienteId))
    const copiaGuardada = await transaccion.get(copia)
    if (itemId) {
      // Se borran los campos opcionales antes de poner los nuevos: si se sacaron, no quedan los de antes
      transaccion.update(referencia, {
        casa: deleteField(),
        pagaQuien: deleteField(),
        reparto: deleteField(),
        conTarjeta: deleteField(),
        ...item,
      })
    } else {
      transaccion.set(referencia, item)
    }
    if (item.conTarjeta && siguiente.exists()) {
      const gasto = gastoEnElResumenSiguiente({ id: referencia.id, ...item }, mesId)
      transaccion.set(copia, { ...gasto, pagado: copiaGuardada.exists() ? copiaGuardada.data().pagado === true : false })
    } else if (copiaGuardada.exists()) {
      transaccion.delete(copia)
    }
  })
}

// Borrar un gasto suelto desde su formulario: también sale su copia del resumen del mes siguiente, si tenía
export function borrarGastoSuelto(uid, mesId, item) {
  const lote = writeBatch(db)
  lote.delete(doc(referenciaItems(uid, mesId), item.id))
  if (item.conTarjeta) lote.delete(doc(referenciaItems(uid, mesDelResumen(mesId)), idEnElResumen(item)))
  return guardarSinTrabar(lote.commit())
}

// Cambia varios gastos juntos (pagar un resumen entero): o se guardan todos, o ninguno
export function actualizarVariosItems(uid, mesId, cambiosPorItem) {
  const lote = writeBatch(db)
  for (const { id, cambios } of cambiosPorItem) {
    lote.update(doc(referenciaItems(uid, mesId), id), cambios)
  }
  return guardarSinTrabar(lote.commit())
}

// Guarda el día en que vence el resumen de una tarjeta en ese mes.
// Se escribe solo esa clave del mapa: los días de las otras tarjetas no se tocan.
export function guardarDiaResumen(uid, mesId, medioPago, dia) {
  return guardarSinTrabar(updateDoc(referenciaMes(uid, mesId), new FieldPath("diasResumen", medioPago), dia))
}

// Escucha solo si un mes existe (sin leer sus gastos): true, false, o null mientras carga.
// La usa el botón "Preparar {mes siguiente}", que aparece solo si ese mes todavía no existe.
export function useMesExiste(uid, mesId) {
  const [datos, setDatos] = useState({ mesId: null, existe: null })

  useEffect(
    () =>
      onSnapshot(
        referenciaMes(uid, mesId),
        (documento) => setDatos({ mesId, existe: documento.exists() }),
        (errorFirestore) => console.error("useMesExiste:", errorFirestore.code, errorFirestore.message)
      ),
    [uid, mesId]
  )

  return datos.mesId === mesId ? datos.existe : null
}

// El resumen general del mes (sueldo, ANSES, otros, Ina): se guarda entero cada vez que cambia algo
export function guardarResumenGeneral(uid, mesId, resumen) {
  return guardarSinTrabar(updateDoc(referenciaMes(uid, mesId), { resumenGeneral: resumenParaGuardar(resumen) }))
}

// "Marcar como cobrado" en el resumen de Mauri (o deshacerlo)
export function guardarCobradoMauri(uid, mesId, cobrado) {
  return guardarSinTrabar(updateDoc(referenciaMes(uid, mesId), { cobradoMauri: cobrado }))
}
