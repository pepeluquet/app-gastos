import { textoACentavos } from "@/lib/dinero"
import { esMesValido } from "@/lib/fechas"

// La cuenta corriente con Ina: el saldo de cada mes se suma al que venía de antes,
// mes a mes, hasta que se ponen a mano y vuelve a cero.
//
// En Firestore (usuarios/{uid}/cuentaIna) se guardan solo los movimientos que no salen
// de los gastos: { mes: "AAAA-MM", tipo, monto, nota }
//   tipo "inicial": el saldo con que arranca la cuenta (lo que traía la planilla).
//                   La cuenta empieza ese mes; lo de antes no se cuenta.
//   tipo "pago":    plata que se pasaron entre ustedes.
//   tipo "ajuste":  una corrección que no sale de los gastos de la app (ej. la mitad del arreglo
//                   del patio, que la planilla le sumó a Ina en noviembre 2026). Se muestra con su nota.
//   monto:          cómo mueve el saldo, en centavos y con signo, igual que el saldo del mes:
//                   positivo = Ina te debe más; negativo = le debés más a Ina.
//                   Si vos le pagás a Ina, tu deuda baja: el monto es positivo.
//                   Si Ina te paga a vos, es negativo.

export const TIPOS_DE_MOVIMIENTO = ["inicial", "pago", "ajuste"]
export const LARGO_MAXIMO_NOTA = 80

// Revisa un movimiento leído de Firestore antes de usarlo
export function esMovimientoMostrable(movimiento) {
  return (
    esMesValido(movimiento?.mes) &&
    TIPOS_DE_MOVIMIENTO.includes(movimiento.tipo) &&
    Number.isInteger(movimiento.monto) &&
    movimiento.monto !== 0 &&
    typeof movimiento.nota === "string"
  )
}

// El mes en que arranca la cuenta: el del saldo inicial (si hay varios, el último).
// Sin saldo inicial, el del primer movimiento. null si no hay movimientos.
export function mesDeInicio(movimientos) {
  const iniciales = movimientos.filter((m) => m.tipo === "inicial").map((m) => m.mes).sort()
  if (iniciales.length > 0) return iniciales.at(-1)
  const meses = movimientos.map((m) => m.mes).sort()
  return meses[0] ?? null
}

// Arma la cuenta mes a mes.
//   meses:       [{ mesId, saldo }] en orden, desde el inicio hasta el mes que se mira
//                (saldo = el "saldo del mes" de resumenConPersona; 0 si el mes no se armó).
//   movimientos: los de Firestore.
// Devuelve [{ mesId, vieneDeAntes, saldoDelMes, pagos, totalPagos, acumulado }]:
//   vieneDeAntes: el acumulado del mes anterior (en el mes de inicio, el saldo inicial);
//   pagos:        los pagos y ajustes de ese mes; totalPagos su suma (con signo);
//   acumulado:    vieneDeAntes + saldoDelMes + totalPagos. Positivo: Ina te debe; negativo: le debés.
// Los meses y movimientos de antes del inicio no cuentan.
export function armarCuenta({ meses, movimientos }) {
  const inicio = mesDeInicio(movimientos)
  const cuenta = []
  let acumulado = 0
  for (const { mesId, saldo } of meses) {
    if (inicio === null || mesId < inicio) continue
    const delMes = movimientos.filter((m) => m.mes === mesId)
    const inicial = mesId === inicio ? delMes.filter((m) => m.tipo === "inicial").reduce((s, m) => s + m.monto, 0) : 0
    const pagos = delMes.filter((m) => m.tipo !== "inicial")
    const totalPagos = pagos.reduce((suma, pago) => suma + pago.monto, 0)
    const vieneDeAntes = acumulado + inicial
    acumulado = vieneDeAntes + saldo + totalPagos
    cuenta.push({ mesId, vieneDeAntes, saldoDelMes: saldo, pagos, totalPagos, acumulado })
  }
  return cuenta
}

// La cuenta del mes que se mira: { vieneDeAntes, saldoDelMes, pagos, acumulado, ... }.
// mesesAnteriores sale de la base (meses cerrados); saldoDelMes lo calcula la pantalla en vivo.
// Sin movimientos, la cuenta arranca este mes en cero. null si el mes es de antes del inicio.
// La usan "Cuenta con Ina" y el resumen general (que toma el acumulado).
export function cuentaDelMes({ movimientos, mesesAnteriores, mesId, saldoDelMes }) {
  const inicio = mesDeInicio(movimientos)
  if (inicio !== null && mesId < inicio) return null
  const cuenta = armarCuenta({ meses: [...mesesAnteriores, { mesId, saldo: saldoDelMes }], movimientos })
  return cuenta.at(-1) ?? { mesId, vieneDeAntes: 0, saldoDelMes, pagos: [], totalPagos: 0, acumulado: saldoDelMes }
}

// "Le debés a Ina" / "Ina te debe" / "Están a mano", según el signo del saldo
export function textoDelSaldo(saldo) {
  if (saldo > 0) return "Ina te debe"
  if (saldo < 0) return "Le debés a Ina"
  return "Están a mano"
}

export const FORMULARIO_PAGO_VACIO = { quien: "yo", monto: "", nota: "" }

// Formulario "Registrar pago" → { pago, errores }.
//   quien: "yo" (le pagué a Ina) o "ina" (Ina me pagó).
export function prepararPago(formulario, mesId) {
  const errores = {}
  const monto = textoACentavos(String(formulario.monto ?? ""))
  const nota = String(formulario.nota ?? "").trim()

  if (formulario.quien !== "yo" && formulario.quien !== "ina") errores.quien = "Elegí quién pagó."
  if (monto === null || monto === 0) errores.monto = "Escribí el monto, por ejemplo 80.000."
  if (nota.length > LARGO_MAXIMO_NOTA) errores.nota = `La nota puede tener hasta ${LARGO_MAXIMO_NOTA} letras.`
  if (!esMesValido(mesId)) errores.mes = "El mes no es válido."

  if (Object.keys(errores).length > 0) return { pago: null, errores }
  const signo = formulario.quien === "yo" ? 1 : -1
  return { pago: { mes: mesId, tipo: "pago", monto: signo * monto, nota }, errores: {} }
}

// Cómo se lee un movimiento: "Le pagaste a Ina" (pago positivo), "Ina te pagó" (pago negativo)
// o, si es un ajuste, su nota
export function quienPagoTexto(pago) {
  if (pago.tipo === "ajuste") return pago.nota || "Ajuste"
  return pago.monto > 0 ? "Le pagaste a Ina" : "Ina te pagó"
}
