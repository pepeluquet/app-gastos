// Los meses de la planilla para importar (Etapa 8) están en la carpeta importacion/,
// que no se sube a Git porque tiene montos personales.
// Solo se leen al probar en la computadora (npm run dev): al publicar, vite.config.js
// cambia este archivo por datosImportacionVacio.js, así nunca quedan dentro de la app.
// Si la carpeta no existe, no hay nada para importar.
const archivos = import.meta.glob("/importacion/*.js", { eager: true })

export const MESES_A_IMPORTAR = Object.assign({}, ...Object.values(archivos).map((archivo) => archivo.MESES ?? {}))
