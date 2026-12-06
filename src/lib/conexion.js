// Con la copia local de Firestore (ver firebase.js), un cambio hecho sin conexión queda
// guardado en el dispositivo enseguida, pero la promesa de Firestore recién termina cuando
// el cambio llega al servidor. Si la pantalla la esperara, quedaría en "Guardando…" hasta
// que vuelva la señal.
// Por eso: con conexión se espera como siempre (así se ve si algo falla); sin conexión
// se sigue enseguida, y si al subirse falla, queda anotado en la consola.
export function guardarSinTrabar(escritura, hayConexion = () => navigator.onLine) {
  if (hayConexion()) return escritura
  escritura.catch((error) => console.error("Un cambio guardado sin conexión no se pudo subir:", error.code, error.message))
  return Promise.resolve()
}

export const MENSAJE_SIN_CONEXION = "Sin conexión no se puede hacer esto. Probá de nuevo cuando vuelva la señal."
