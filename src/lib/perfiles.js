import { MEDIOS_DE_PAGO } from "@/lib/gastoFijo"

// Cada cuenta que entra a la app tiene un perfil: qué medios de pago usa y qué partes de la app ve.
// - completo: la app de Pepe, con sus tarjetas y cuentas, casas, repartos, Mauri, Ina y Aldana.
// - simple: la de Ina (y de cualquier otra cuenta que se sume): sus medios de pago y nada de
//   repartos ni cobros, solo sus gastos. Sus datos van aparte, como los de cada cuenta.
// El perfil sale del UID (el código de cada cuenta de Google en Firebase). No es secreto:
// quién puede entrar lo deciden las reglas de Firestore, no esto.
//
// secciones: las pestañas que ve (las rutas de Navegacion.jsx, sin la barra: "fijos", "resumenes"...);
//   "mes" siempre está. Una sección que no tiene no aparece ni se puede abrir escribiendo la dirección.
// repartos: casa, quién paga y reparto en los formularios, y los cobros fijos (alquiler de Mauri).
// aldana: la calculadora de horas y el aviso del aguinaldo de Aldana.

export const UID_PEPE = "BSDHP1XaiKhltsXw5ogKiPbfHLN2"

export const PERFILES = {
  completo: {
    id: "completo",
    medios: ["tarjeta-bbva", "tarjeta-mp", "cuenta-mp", "cuenta-bbva"],
    secciones: ["mes", "fijos", "cuotas", "resumenes", "anual", "inversiones", "importar"],
    repartos: true,
    aldana: true,
  },
  simple: {
    id: "simple",
    medios: ["tarjeta-365", "cuenta-provincia", "cuenta-mp"],
    secciones: ["mes", "fijos", "cuotas", "anual"],
    repartos: false,
    aldana: false,
  },
}

export function perfilDe(uid) {
  return uid === UID_PEPE ? PERFILES.completo : PERFILES.simple
}

// ¿El perfil ve esta sección? "fijos", "resumenes"... ("mes" siempre)
export function tieneSeccion(perfil, seccion) {
  return seccion === "mes" || perfil.secciones.includes(seccion)
}

// Los medios de pago que se ofrecen para elegir, en el orden del perfil
export function mediosDelPerfil(perfil) {
  return perfil.medios.map((id) => MEDIOS_DE_PAGO.find((medio) => medio.id === id))
}

export function tarjetasDelPerfil(perfil) {
  return mediosDelPerfil(perfil).filter((medio) => medio.tipo === "tarjeta")
}

export function cuentasDelPerfil(perfil) {
  return mediosDelPerfil(perfil).filter((medio) => medio.tipo === "cuenta")
}
