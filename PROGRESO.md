# Progreso

Estado del trabajo para retomar en otra computadora o sesión. Se actualiza al cerrar cada paso.

## Dónde estamos (2026-12-05)

- **Etapa 1 (Base): terminada.** Unida a `main` y subida a GitHub.
- **Etapa 2 (Gastos fijos): en curso**, en la rama `etapa-2-gastos-fijos`.

| Paso | Qué | Estado |
|---|---|---|
| A | Funciones de dinero en centavos (`src/lib/dinero.js`) con tests | ✅ |
| B | Validación de gasto fijo (`src/lib/gastoFijo.js`) con tests | ✅ |
| C | Reglas de Firestore que validan plantilla y `config/general` | ✅ publicadas (se re-publicaron el 2026-12-05, ver Decisiones) |
| D | Menú con React Router (`/` Mes, `/fijos` Gastos fijos) | ✅ probado en celular y computadora |
| E | Dólar de tarjeta editable | ✅ probado en computadora y celular ($ 1.525 guardado) |
| F | Lista de gastos fijos (lee Firestore, total en pesos) | ⏭️ **siguiente** (planificar y pedir OK) |
| G | Agregar y editar gasto fijo (desactivar en vez de borrar) | pendiente |

### Paso E: cómo quedó
- `src/lib/config.js`: `prepararDolarTarjeta(texto)` devuelve `{ centavos, error }` (tests en `config.test.js`).
- `src/hooks/useConfig.js`: lee `config/general` en tiempo real y guarda con `setDoc(..., { merge: true })`.
  Si falla la lectura, el código de error de Firestore aparece en la consola del navegador (F12).
- `src/components/TarjetaDolar.jsx`: tarjeta en "Gastos fijos" con Editar / Guardar / Cancelar.
- Limitación conocida: sin conexión, "Guardando…" queda esperando hasta que vuelve internet.

## Decisiones tomadas

- **Navegación:** React Router (`react-router` v7), `BrowserRouter` en `main.jsx`.
- **Categorías (lista fija):** Servicios, Casa, Suscripciones, Auto, Tarjetas, Personal, Otros.
- **Medios de pago:** se guarda el id: `tarjeta-bbva`, `tarjeta-mp`, `cuenta-mp`, `cuenta-bbva` (cada uno con tipo `tarjeta` o `cuenta`).
- **Configuración:** documento `usuarios/{uid}/config/general` (Firestore necesita un número par de segmentos).
- **Dólar de tarjeta** guardado en centavos (ej. $ 1.525 → `152500`).
- **Montos:** `textoACentavos` rechaza `1234.56` (punto como decimal es ambiguo); `1.234` = mil doscientos treinta y cuatro.
- **`activo`** no lo pone `prepararGastoFijo`: se agrega al crear, así editar no reactiva un gasto desactivado.
- **Reglas de Firestore:** solo el UID de Pepe. Las listas de categorías, monedas y medios están repetidas en `firestore.rules`; `src/lib/reglasFirestore.test.js` avisa si se desincronizan. Las reglas se publican **a mano** pegándolas en la consola (no hay Firebase CLI todavía).
- **Fuente Inter** como paquete (`@fontsource-variable/inter`), para que funcione sin conexión en la PWA.
- **`npx shadcn add` escribe mal el import de `cn`** (`from "cn"`) y agrega el paquete `cn` a package.json.
  Después de agregar un componente: corregir a `from "@/lib/utils"` y dejar package.json como estaba.
- **Reglas publicadas ≠ reglas del repo:** el 2026-12-05 la consola tenía las reglas por defecto (`if false`)
  y la app daba `permission-denied`. Se publicó `firestore.rules` del repo. Si vuelve a pasar, comparar ahí primero.
- Paquetes que solo se usan al compilar (tailwind, shadcn, tw-animate-css, fuente, vitest) van en `devDependencies`.

## Para preparar otra computadora

1. `git clone https://github.com/pepeluquet/app-gastos.git` y `git switch etapa-2-gastos-fijos`.
2. `npm install`.
3. Copiar `.env.example` como `.env.local` y completarlo con la config de la consola de Firebase
   (Configuración del proyecto → General → Tus apps → app web). `.env.local` no está en Git a propósito.
4. `npm test` (tienen que pasar 29) y `npm run dev`.
5. Entrar con Google: la sesión es por navegador y por puerto, hay que volver a loguearse.

## Pendientes anotados para más adelante

- Actualizar Node a 24 LTS (Firebase pide >= 24.12; hoy funciona porque corre en el navegador).
- El JavaScript pesa ~760 kB por Firebase: revisar en la Etapa 9 (PWA).
- Etapa 9: configurar en Firebase Hosting que toda ruta cargue `index.html` (si no, recargar en `/fijos` da 404).
- Si el login falla en el celular o en la PWA, cambiar `signInWithPopup` por `signInWithRedirect`.
- Tests automáticos de las reglas con el emulador de Firebase (requiere Java y Firebase CLI).
- El aviso del linter en `src/components/ui/button.jsx` (only-export-components) es normal de shadcn: se deja.
- Los errores `Cross-Origin-Opener-Policy` en la consola al loguearse vienen del popup de Google: inofensivos.
