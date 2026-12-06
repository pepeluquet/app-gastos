import { mesActual } from "@/lib/fechas"

// Cada mes tiene su dirección: el actual es "/" y los demás "/mes/2027-01"
export function direccionDelMes(mes) {
  return mes === mesActual() ? "/" : `/mes/${mes}`
}

// Lo mismo para los resúmenes: "/resumenes" y "/resumenes/2027-01"
export function direccionDeResumenes(mes) {
  return mes === mesActual() ? "/resumenes" : `/resumenes/${mes}`
}
