import { mesesEntre, moverMes } from "@/lib/fechas"

// Cálculos de las compras en cuotas. Cada compra guarda:
//   montoCuota:   lo que se paga cada mes, en centavos (en su moneda);
//   cuotas:       cuántas cuotas son en total (1 o más);
//   primeraCuota: el mes ("YYYY-MM") en que se paga la cuota 1.
// Qué cuota cae en cada mes NO se guarda: se calcula, así nunca se desacomoda.

// Qué número de cuota se paga ese mes (1, 2, ...), o null si ese mes no hay cuota
export function cuotaDelMes(compra, mesId) {
  const numero = mesesEntre(compra.primeraCuota, mesId) + 1
  if (numero < 1 || numero > compra.cuotas) return null
  return numero
}

// Para cargar una compra que ya venía pagándose: "en diciembre pago la 9" → la primera fue en abril
export function primeraCuotaDesde(mesId, numeroCuota) {
  return moverMes(mesId, -(numeroCuota - 1))
}

// El mes de la última cuota
export function ultimoMesDeCuotas(compra) {
  return moverMes(compra.primeraCuota, compra.cuotas - 1)
}

// Las cuotas que caen en un mes, de las compras activas: [{ compra, numero, esLaUltima }]
export function cuotasDelMes(compras, mesId) {
  return compras
    .filter((compra) => compra.activo)
    .map((compra) => ({ compra, numero: cuotaDelMes(compra, mesId) }))
    .filter(({ numero }) => numero !== null)
    .map(({ compra, numero }) => ({ compra, numero, esLaUltima: numero === compra.cuotas }))
}

// Cuánto suman las cuotas en los próximos meses, por tarjeta, para ver cuándo se alivia el resumen.
// Pesos y dólares van aparte (en centavos de cada moneda): pasarlos a pesos lo decide la pantalla.
// Devuelve [{ mes, porTarjeta: { "tarjeta-bbva": { pesos, dolares } } }], un elemento por mes.
export function proyeccionCuotas(compras, desdeMes, cantidadMeses) {
  return Array.from({ length: cantidadMeses }, (_, indice) => {
    const mes = moverMes(desdeMes, indice)
    const porTarjeta = {}
    for (const { compra } of cuotasDelMes(compras, mes)) {
      porTarjeta[compra.tarjeta] ??= { pesos: 0, dolares: 0 }
      if (compra.moneda === "USD") porTarjeta[compra.tarjeta].dolares += compra.montoCuota
      else porTarjeta[compra.tarjeta].pesos += compra.montoCuota
    }
    return { mes, porTarjeta }
  })
}
