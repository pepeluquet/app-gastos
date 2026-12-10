# Progreso

Estado del trabajo para retomar en otra computadora o sesión. Se actualiza al cerrar cada paso.

## Dónde estamos (2026-12-10)

- **Vencimientos: por pagar arriba, pagados plegados (2026-12-10, rama `lista-por-pagar`):** pedido de Pepe, ver
  enseguida cómo viene el mes. En "Vencimientos" y "Servicios de las casas", lo que falta pagar queda a la vista
  (por día) y lo pagado va en "✓ Pagados (N)", plegado; si no falta nada, "No queda nada por pagar".
  - Un resumen de tarjeta pasa a pagados recién con todos sus gastos pagados (`separarPorPagar` en `lib/mes.js`, con tests).
  - El cuadradito del día toma el color del estado (ámbar, gris, verde con tilde). Los colores de los estados
    están en `lib/colores.js` (`clasesDeEstado`), compartidos con el cartel.
  - Probado con diciembre y noviembre, en celular y pantalla ancha. Idea pendiente: marcar en rojo lo vencido.

- **Resumen general (2026-12-09, unido a `main` y publicado, app y reglas):** pedido de Pepe, el cuadro de la planilla.
  - Arriba en Resúmenes: Sueldo y ANSES (casillas, se guardan al salir) + Mauri ("Total a cobrar") + otros cobros y
    pagos con detalle (ej. "regalo papá") ± Ina (**saldo acumulado**, con casilla para sacarla) − "Total del mes" =
    **Te sobran / Te faltan** (verde / rojo).
  - Se guarda en `meses/{mes}.resumenGeneral = { sueldo, anses, incluirIna, otros: [{ id, detalle, tipo, monto }] }`
    (hasta 20 otros). Mauri, Ina y gastos salen de la app. Cálculo en `src/lib/resumenGeneral.js` (+ tests con el
    cuadro de noviembre de la planilla: $ 1.018.253,82). Pantalla en `ResumenGeneral.jsx`.
  - `cuentaDelMes` (cuentaIna.js) la usan el cuadro y "Cuenta con Ina"; `ResumenesDelMes` lee la cuenta una vez.
  - Probado en noviembre (cargar, recargar, otro, Ina, rojo) y dejado vacío. **Ojo:** en noviembre los números de la
    app no coinciden con la planilla (gastos $ 2.484.991,87 vs $ 1.611.698,01; Mauri $ 728.877,50 vs $ 733.523,37;
    Ina acumulado vs −$ 289.325,54). Revisar con diciembre real si el resultado es razonable.
  - Ideas: proponer el ANSES del mes anterior.

- **App de la familia, opción A (2026-12-08):** es un proyecto aparte, en `../app-gastos-familia`
  (repo `pepeluquet/app-gastos-familia`, Firebase `app-gastos-familia-pepe`, puerto 5175). Su avance está en
  el PROGRESO.md de esa carpeta. Paso 1 (base limpia) hecho; sigue el paso 2 (medios configurables).

- **App de Ina, opción B: perfiles (2026-12-08; pasos 1 a 3 unidos a main y publicados, reglas incluidas; falta el paso 4: que Ina la pruebe con su cuenta):**
  - Plan: misma app, Ina entra con su Google y ve solo sus datos, en modo simple. Pasos: 1) perfiles y medios;
    2) modo simple (sin Resúmenes, Inversiones, casas/repartos, Mauri, "Lo paga Ina", Aldana); 3) reglas con el UID
    de Ina (ella entra una vez; el UID sale de Firebase → Authentication) y publicarlas con OK; 4) probar todo.
    Después: opción A, una app aparte simple para los padres y el hermano de Pepe.
  - Ina: Mes, Gastos fijos, Cuotas y Anual; dólares se dejan como están.
  - Paso 1 hecho: `src/lib/perfiles.js` (`perfilDe(uid)`: Pepe → completo, cualquier otra cuenta → simple;
    `mediosDelPerfil`, `tarjetasDelPerfil`, `cuentasDelPerfil`, con tests). Medios nuevos en `MEDIOS_DE_PAGO`:
    **Tarjeta 365** (`tarjeta-365`, azul `#004B8D`, etiqueta "365") y **Débito Banco Provincia** (`cuenta-provincia`,
    campo `largo` para el nombre del formulario). Los formularios, "Pagué con…", el cambio de medio y las cuotas
    ofrecen solo los medios del perfil. Reglas ya aceptan los medios nuevos (sin publicar todavía).
  - Paso 2 hecho: el perfil dice `secciones` (`tieneSeccion`), `repartos` y `aldana`. En el simple: la navegación
    muestra Mes, Fijos, Cuotas y Anual; /resumenes, /inversiones e /importar vuelven al mes (`soloSi` en App.jsx);
    sin "Casa y reparto" en los tres formularios, sin cobros fijos en Gastos fijos, sin calculadora ni aviso de Aldana.
    Lo demás de Mauri/Ina/casas se oculta solo porque depende de datos que Ina no tiene. Probado forzando el perfil
    simple en local (sin guardar nada).
  - Paso 3 hecho y publicado: UID de Ina `lL3QBxLPjZNcFvV0uuFZwLkpfsq2` sumado a `esUsuarioPermitido`.
    Cada cuenta lee y escribe solo `usuarios/{su uid}` (esElDueno). Las reglas y la app van juntas: si se publican
    las reglas sin la app, Ina vería la app completa de Pepe (vacía).
  - "Sin azul" ya no rige para la app (solo para resúmenes y trabajos de la facultad).
- **Horas de Aldana (2026-12-08, unido a main y publicado; valor hora guardado: $ 13.500):**
  - En el pago "aldana" del mes (no en el aguinaldo), arriba del monto: **Calcular por horas** (`CalculadoraAldana.jsx`).
    Horas trabajadas × valor hora = monto; "Usar este monto" lo guarda como monto real con `horas` y `valorHora`.
  - El valor hora vive en `config/general.valorHoraAldana`: arranca de ahí y, si se usa uno nuevo, se actualiza.
  - Cálculo en `src/lib/horasAldana.js` (centésimos de hora, enteros; máximo 744 h), tests en horasAldana.test.js.
  - Reglas: `tieneHorasValidas` en los gastos del mes y `valorHoraAldana` en la config (dolarTarjeta pasa a opcional).
- **Servicios por casa ordenados (2026-12-07, unido a main y publicado):** en cada casa
  primero Servicoop, después Camuzzi y al final los demás por nombre (`ordenarServicios` en repartos.js, con test). Mismo orden en "A cobrarle a Mauri", después del alquiler (`ordenarFilasPorServicio`).
- **Compras con tarjeta (2026-12-07, unido a main y publicado):**
  - "Agregar gasto" con tarjeta pregunta **"¿En qué resumen entra?"**: el del mes que viene (por defecto; se guarda con
    `conTarjeta` = esa tarjeta y pagado) o el de este mes (como antes). Solo si lo pago yo.
  - Bloque **"Compras con tarjeta de este mes"** en la pantalla del mes, por tarjeta y con total: todo lo que tiene
    `conTarjeta` (compras y gastos de cuenta pagados con "Pagué con…"). No suma en el mes (`comprasConTarjetaDelMes`).
  - `guardarGastoSuelto` / `borrarGastoSuelto` (useMes.js, reemplazan a editarItem/borrarItem en el formulario)
    acomodan la copia `con-tarjeta-{id}` del mes siguiente si existe; si la copia ya estaba pagada, se respeta.
  - Regla: `conTarjeta` vale en un gasto de cuenta o en uno con esa misma tarjeta, siempre pagado.
  - Probado en diciembre (compra de prueba: agregar, pasar a "este mes", borrar) y con meses 2030 de prueba (borrados).
- **Pagar con tarjeta un gasto de cuenta (unido a `main` y publicado, app y reglas, el 2026-12-07):**
  - Cómo lo lleva Pepe: el resumen de una tarjeta trae compras del mes ANTERIOR, ya hechas. Ej.: "pague camuzzi con tarjeta"
    en el resumen MP de diciembre es el camuzzi de noviembre; el de diciembre es otro, todavía sin pagar.
  - Corrección de datos: se devolvieron como estaban camuzzi Duraznillo/Sauco y utn (Estimado, su medio de siempre) y se
    volvieron a crear "pague camuzzi con tarjeta" ($ 160.597,55) y "UTN" ($ 111.000) en el Resumen MP.
  - Botones "Pagué con Tarjeta MP / BBVA" en los gastos de cuenta (`src/lib/pagoConTarjeta.js` + tests): el gasto queda
    pagado con `conTarjeta`; no suma en mis totales del mes (`cuentaEnMisTotales` en `mes.js`, también en el anual) pero sí
    para Mauri e Ina. El mes siguiente entra al resumen como "camuzzi sauco (de diciembre)", sin reparto, con id fijo
    `con-tarjeta-{id}`: al momento si ese mes existe (transacción `pagarConTarjeta` en `useMes.js`), si no, al prepararlo.
    "Deshacer pago" (`deshacerPagoConTarjeta`) lo saca de los dos lados.
  - "Medio de pago de este mes" en un gasto de cuenta ofrece solo cuentas.
  - Probado: camuzzi Sauco (y deshecho), y con meses de prueba 2030-01/02 el caso con el mes siguiente ya creado (borrados).
  - Datos (2026-12-07, pedido de Pepe): **claro, autocredito y utn** pasaron a Cuenta MP en Gastos fijos (no se debitan solos
    de la tarjeta: Pepe elige cada mes cómo pagarlos). En diciembre, los claro y autocredito del Resumen MP (los de noviembre)
    pasaron a gastos sueltos "claro (de noviembre)" y "autocredito (de noviembre)"; se agregaron claro y autocredito de
    diciembre en Cuenta MP (Estimado) y la utn de diciembre pasó a Cuenta MP. La "UTN" del Resumen MP es la de noviembre.
  - **Patentes** (2026-12-07): "patente Kicks" y "patente Suran" eran los valores de principio de año; hoy las patentes las paga
    Ina con tarjeta en "patentes en cuotas (hasta enero)", 50 % Ina, última cuota en enero. Se borraron de diciembre y se
    **desactivaron** en Gastos fijos. En enero llegan los valores nuevos: Pepe decide si las paga Ina, él, o una cada uno
    (reactivarlas con el monto nuevo y el reparto que corresponda; Patente Kicks 50 % Ina, Suran solo Pepe).
- **Medio de pago del mes y "Guardar monto" (unido a `main` y publicado el 2026-12-07):**
  - **Bug:** el campo "Monto real" arrancaba vacío con el estimado en gris (placeholder); al tocar "Guardar monto"
    se guardaba vacío y el gasto seguía en Estimado. Ahora arranca escrito (`textoInicialDelMonto` en `accionesMes.js`).
  - **Medio de pago de este mes:** selector en las acciones de cada gasto (no en cuotas ni gastos sueltos, que tienen su
    formulario). Cambia solo el gasto del mes, no el fijo (`mediosPosibles`, `cambiosAlCambiarMedio` + tests).
    Pedido de Pepe: camuzzi y UTN a veces se pagan con Tarjeta MP, Tarjeta BBVA o Cuenta MP.
  - **Lo paga Ina:** sin estado ni "Marcar pagado" (lo paga con su tarjeta); solo se corrige el monto.
  - **Datos de diciembre:** los dos camuzzi y la utn de la plantilla pasaron a Tarjeta MP con su monto real; se borraron
    los renglones sueltos "pague camuzzi con tarjeta" ($ 160.597,55 = los dos camuzzi) y "UTN" (repetida).
    El estimado de $ 227.009,66 del seguro Suran venía de noviembre ("sancor seguro autocred"); el real es $ 60.920,04.
- **Limpieza (unida a `main` el 2026-12-07):** se sacó de `firestore.rules` la regla general con
  comodín (+ 2 tests) y se actualizó este archivo. Reglas **publicadas** el 2026-12-07 (Pepe lo pidió). Probado:
  Mes, Fijos, Cuotas, Resúmenes, Anual e Inversiones leen sin errores de permisos. Las reglas de escritura de
  las 7 colecciones no cambiaron. `main` coincide con lo publicado.
- **Vencimientos compactos y colores de tarjetas (unido a `main` y publicado el 2026-12-07):** pedido de Pepe
  (había que bajar mucho y costaba buscar un gasto).
  - Cada renglón en 2 líneas (componente `Renglon` en `ListaVencimientos.jsx`): nombre y monto arriba;
    "Cuenta MP · 50 % a Ina" y el estado (`EstadoChip chico`) abajo. Renglón de 80 → 56 px; lista principal
    de diciembre 838 → 530 px en el celular. El nombre puede ocupar 2 líneas (cortarlo escondía "Resumen Merca…").
  - `nombreCortoMedioPago` ("Cuenta MP") y `colorDeTarjeta` en `gastoFijo.js` (+ tests, con uno de contraste WCAG).
  - Resúmenes de tarjeta: franja a la izquierda (`boxShadow inset`, no corre el contenido) y etiqueta
    "BBVA" (blanco sobre `#001391`) o "MP" (negro sobre `#FFE600`). CLAUDE.md: "sin azul, salvo la Tarjeta BBVA".
  - Ideas que quedaron: extender la franja a los gastos de adentro del resumen abierto; un buscador en Vencimientos.
- **Colores en toda la app (unido a `main` y publicado el 2026-12-07):** pedido de Pepe.
  - Paso 1: `src/components/MedioDePago.jsx` con `EtiquetaTarjeta` (sacada de `ListaVencimientos`) y `MedioDePago`
    (tarjetas con color, cuentas como texto). Usado en Fijos (lista y tabla), Cuotas (lista y proyección),
    totales del mes y Preparar mes. Los formularios no: el desplegable del navegador no admite colores.
  - Paso 2: `src/lib/colores.js` (+ tests de contraste): `PastillaCategoria` en Fijos y Cuotas; "Falta pagar"
    ámbar suave y "Pagado" verde suave; en Resúmenes, Mauri violeta e Ina frambuesa, y cada casa con el color
    de su persona. Decisiones anotadas en CLAUDE.md (Diseño).

- **Etapa 1 (Base): terminada.** Unida a `main` y subida a GitHub.
- **Etapa 2 (Gastos fijos): terminada.** Unida a `main` el 2026-12-05 y subida a GitHub.
- **Etapa 3 (Vista del mes): terminada.** Unida a `main` el 2026-12-05 y subida a GitHub.
- **Etapa 4 (Preparar mes siguiente): terminada.** Unida a `main` el 2026-12-05 y subida a GitHub.
- **Etapa 5 (Compras en cuotas): terminada.** Unida a `main` el 2026-12-05 y subida a GitHub.
- **Etapa 6 (Casas y repartos): terminada.** Unida a `main` el 2026-12-05 y subida a GitHub.
- **Etapa 7 (Resumen anual): terminada.** Unida a `main` el 2026-12-05 y subida a GitHub.
- **Etapa 8 (Importar el historial de Google Sheets): terminada.** Unida a `main` el 2026-12-05 y subida a GitHub.
- **Etapa 9 (PWA y publicación en Firebase Hosting): terminada.** Publicada el 2026-12-06 en https://app-gastos-pepe.web.app, instalada en el Android de Pepe (login OK). Unida a `main` el 2026-12-06.
- **Extra: gastos sueltos en el mes ("Agregar gasto")**: terminado: unido a `main` y publicado el 2026-12-06. Pedido de Pepe: regalos compartidos con Mauri (si los paga él se restan de lo que se le cobra).
- **Etapa 10 (Extras: aguinaldo de Aldana, inversiones FIMA y Cocos): terminada.** Unida a `main` y publicada el 2026-12-06. Reglas de `inversiones` publicadas el 2026-12-06.

### Extra: saldo con Ina (unido a `main` y publicado, app y reglas, el 2026-12-06)

Pedido de Pepe: lo que paga Ina no tiene que sumarse a sus gastos, y el saldo con Ina se arrastra mes a mes hasta saldarse.
- **Pantalla del mes:** lo que paga Ina sale de Vencimientos y va en su bloque **"Lo paga Ina"** con su total
  (`loPagaIna` y `vencimientosDeIna` en `src/lib/mes.js`). En los totales ya no sumaba.
- **Resúmenes → Cuenta con Ina:** viene de antes + saldo de este mes + pagos entre ustedes = **saldo acumulado**.
  Botón "Registrar pago" (quién pagó, monto, nota) y "Borrar" para un pago mal cargado.
- **Datos:** colección `usuarios/{uid}/cuentaIna`: `{ mes, tipo: "inicial" | "pago" | "ajuste", monto (centavos con signo:
  + Ina debe más, − Pepe debe más), nota }`. Cálculo en `src/lib/cuentaIna.js` (+ tests); lectura en `src/hooks/useCuentaIna.js`
  (lee una vez los meses desde el inicio hasta el anterior y les calcula el saldo del mes con `resumenConPersona`).
- Cargados: saldo inicial **− $ 1.713,58** en mayo 2026 (lo que traía la planilla hasta abril) y el **pago de $ 80.000**
  de Pepe a Ina en septiembre. Hasta septiembre da igual que la planilla (− $ 102.381,38).
- **Patio:** Pepe confirmó que vale la planilla: ajuste (tipo `"ajuste"`, se muestra con su nota) de **+ $ 285.000** en
  noviembre. Noviembre queda en − $ 4.325,37 (planilla − $ 4.325,54) y diciembre, por ahora, Ina debe $ 49.496,79.
- `firestore.rules`: regla nueva `esMovimientoInaValido` para `cuentaIna` (+ test), publicada: rechaza movimientos mal armados.

### Extra: dólar del día (unido a `main` y publicado el 2026-12-06)

- En Gastos fijos, junto al dólar de tarjeta, botón **"Traer el de hoy"**: trae el **dólar oficial de venta** de
  dolarapi.com (gratis, sin clave; Pepe eligió el oficial de venta: lo que cuesta comprar los dólares) y lo deja en el
  formulario con la fecha; se guarda recién con "Guardar". Si falla, avisa y se puede escribir a mano.
- `src/lib/cotizacion.js` (+ tests): `leerCotizacion` y `traerDolarOficial`. El dólar de cada mes no cambia: se copia al crearlo.

### Extra: mes más ordenado (unido a `main` y publicado el 2026-12-06)

Pedido de Pepe al cargar diciembre (los fijos de tarjeta se veían mezclados y repetidos):
- **Datos:** netflix, prime y spotify de Cuenta BBVA eran los mismos de la Tarjeta MP repetidos a la vista: desactivados
  en la plantilla y borrados de octubre, noviembre y diciembre (mayo–septiembre quedan: ahí la tarjeta MP era un solo renglón).
  El 50 % de Mauri pasó al Netflix y Prime de Tarjeta MP (plantilla y esos 3 meses). Dólar de diciembre y general: $ 1.621,95.
- **Cada resumen de tarjeta** separa sus gastos en **Fijos** (de la plantilla), **Cuotas** (compras, o "(cuota x de y)" en el
  nombre) y **Otros consumos**, y dice **"Incluye US$ X"**: los dólares a comprar (Pepe paga con dólares en cuenta, sin impuestos).
- **Servicios de las casas:** Camuzzi y Servicoop (gastos de cuenta con casa) van en su propio bloque con el total, abajo de Vencimientos.
- Funciones nuevas con tests en `src/lib/mes.js`: `agruparGastosDelResumen`, `dolaresDelResumen`, `esServicioDeCasa`.

### Pendientes: carga de datos (2026-12-06)

1. [x] **Gastos fijos en la plantilla** (cargados desde la consola con `prepararGastoFijo`, igual que el formulario):
   29 nuevos con el monto de noviembre (o el que pasó Pepe), así "Preparar Diciembre 2026" muestra 30 fijos + el alquiler.
   - Dólares (Tarjeta MP): Netflix US$ 12,35, Spotify US$ 2,81, Microsoft US$ 2,96, Claude US$ 20.
   - Avalian $ 198.045,76, vence el 18. UTN y Prevención con Tarjeta BBVA; autocrédito con Tarjeta MP.
   - "seguro" pasó a llamarse **seguro Kicks** (lo paga Ina, 50 %) y "sancor seguro autocred" **sancor seguro Suran** (solo Pepe).
   - Sancor seg casa 50 % Ina; Prevención es el seguro de retiro de Pepe (Personal). Patente Kicks 50 % Ina.
   - **circo** quedó **desactivado** (terminó; quizás vuelve en febrero o marzo). La Huella no se cargó (ya no entrenan).
   - "patentes en cuotas (hasta enero)" (Ina, Cuenta MP): desactivarlo después de enero (cuota 6 de 6).
   - Internet ahora lleva el reparto de $ 15.000 a Ina.
   - "claro y actitud" (Tarjeta MP) se separó en **actitud (gym)** $ 61.000 (Personal, Cuenta MP: es transferencia) y **claro** $ 18.856 (Tarjeta MP).
   - "gym" ($ 57.000) y "claro" ($ 20.000) de Cuenta MP quedaron **desactivados**: en la planilla eran el mismo gasto repetido a la vista.
2. [x] **Cuotas en curso en "Cuotas"** (con `prepararCompra`, cuota de noviembre como "cuota actual"), todas Tarjeta BBVA y Personal:
   Notebook 11/12 en diciembre ($ 41.666,67 a Ina), Grimoldi 7/9, Sox 3/3 y Coderhouse 12/12 (terminan en diciembre).
   Tarjeta MP (vence el 10), cuota de diciembre: aspiradora 1/6 (Casa), matercon 2/3 (Casa), the mind 2/4 (Personal),
   vasos térmicos 2/3 (Casa). "Preparar Diciembre 2026" muestra 37 gastos (29 fijos + 8 cuotas): $ 2.201.679,71 estimado.
   Días de resumen: diciembre los copia de noviembre (BBVA 11, MP 10), que coincide con lo que dijo Pepe.
   - Historial: en noviembre se borraron "claro" ($ 20.000) y "gym" ($ 57.000) de Cuenta MP, que repetían "claro y actitud"
     de la Tarjeta MP (Pepe lo pidió). Noviembre pasó de $ 2.605.554,15 a $ 2.528.554,15.
3. [x] **Recategorizar "Otros"** (76 gastos de mayo a noviembre): Personal (BHN vida, Notebook, Grimoldi, Asics,
   zapas, Sox, parlantito, cine, Prevención), Auto (SMYRA, "seguro" = el de la Kicks), Casa (Sancor seg casa, Faena,
   super, Ecomarket, Chamgo) y Tarjetas ("fijo", "cuotas"). Anual 2026: $ 15.899.191,41 (igual que antes).
   Santa Cecilia SRL, Clemente Junior, Seven Sport y On City termo (mayo) → Personal (súper y un termo).
   CARVIL → Auto y Centro de Elear → Personal (estudio de Pepe). Ya no queda nada en "Otros".
4. [x] **Patio de noviembre: resuelto, sin cambios.** El arreglo costó $ 570.000 en total; Ina le pagó a Pepe su mitad
   ($ 285.000) aparte. "patio y enchufes" ($ 155.143,38, Tarjeta MP, Casa) es solo una parte y queda **sin reparto**
   (ya está saldado). Saldo con Ina de noviembre en la app: le debo $ 94.599,01 (la planilla además contaba el patio).
5. [x] **Meses de 2025: no se cargan** (decisión de Pepe, 2026-12-06): el historial empieza en mayo 2026.

### Etapa 10: pasos (plan aprobado el 2026-12-06)

Decisiones: Aldana se reconoce por el nombre ("aldana", también en los meses importados); el aguinaldo es la mitad
del mejor mes del semestre contando solo montos reales. Inversiones: cada carga tiene fondo (FIMA | Cocos), fecha,
**aporte** de ese día y **saldo total** ese día (lo aportado más lo que ganó); la ganancia sale de saldo − aportes sumados.

- [x] **A. Cálculo del aguinaldo:** `src/lib/aguinaldo.js` (+ tests): meses del semestre, pagos a Aldana, mitad del mejor mes.
- [x] **B. Aguinaldo en el mes:** en junio y diciembre, aviso con el monto sugerido y botón "Agregarlo" (gasto suelto, 50 % Ina, copia medio de pago y día del pago a Aldana del mes). Lee los 5 meses anteriores con `useSemestre` (usa `leerMeses` de `useAnio.js`). Probado en junio 2026: sugiere $ 130.000 (la planilla tenía $ 130.500); con julio–noviembre, diciembre 2026 sugiere $ 162.500.
- [x] **C. Inversiones:** `/inversiones` en el menú (en el celular dice "Fondos", y "Gastos fijos" dice "Fijos": 6 secciones
  no entraban). `src/lib/inversiones.js` (+ tests): ganancia = saldo − aportes sumados, y lo que rindió cada carga desde la
  anterior. Formulario en `/inversiones/nueva` (`?fondo=Cocos`) y `/inversiones/:id` (editar y borrar). Probado con
  cargas de prueba (borradas). Reglas nuevas publicadas el 2026-12-06 (`npm run publicar:reglas`).
- [x] **D. Gráfico de evolución:** `src/components/GraficoFondo.jsx` en cada fondo (con 2 cargas o más): saldo (verde) y aportado (gris punteado), rectas de carga a carga, así la distancia es la ganancia. Eje sin arrancar en 0 (`marcasDelRango`). Mouse o dedo: línea vertical y cartel con los números. Probado en compu y celular con cargas de prueba (borradas).
- [x] **E. Probar, unir a `main` y publicar.** Hecho el 2026-12-06, con las reglas de Firestore.

### Extra: gastos sueltos ("Agregar gasto")

- Botón "Agregar gasto" abajo de los vencimientos del mes → formulario en `/mes/AAAA-MM/gasto/nuevo`
  (nombre, categoría, medio de pago, moneda, monto, día, "Ya está pagado", casa y reparto).
- Se guarda como un item más del mes con origen `manual` y el monto ya como real (`src/lib/gastoSuelto.js`, con tests).
  Con tarjeta no queda pagado: se suma al resumen.
- Cada gasto `manual` tiene "Editar o borrar este gasto" (`/mes/AAAA-MM/gasto/:id`); borrar pide confirmar.
  Los importados de la planilla también son `manual`, así que se pueden corregir igual (ej. los que quedaron en "Otros").
- Probado en noviembre 2026: regalo de $ 110.000 a medias con Mauri → +$ 55.000 en "A cobrarle a Mauri";
  pagado por Mauri → − $ 55.000. Se borró después y noviembre quedó como estaba.

### Etapa 9: pasos (plan aprobado el 2026-12-05)

Decisiones: ícono "$" blanco sobre verde; datos sin conexión (copia local de Firestore); reglas de Firestore por terminal.
Publicar (`firebase deploy`) solo cuando Pepe lo pida.

- [x] **A. App instalable:** `vite-plugin-pwa` (ficha "Gastos de Pepe", verde y fondo de la app, pantalla completa) y
  service worker que guarda los archivos (abre sin conexión; se actualiza solo). Íconos desde `public/icono.svg`
  con `npx pwa-assets-generator`. Probado con `vite preview` (configuración "app-gastos-publicada"): service worker
  activo y la app abre con el servidor apagado.
- [x] **B. Datos sin conexión:** copia local de Firestore en `firebase.js` (`persistentLocalCache`, varias pestañas).
  Sin conexión, las escrituras no se esperan (`guardarSinTrabar` en `src/lib/conexion.js`) para que no quede
  "Guardando…"; preparar el mes e importar avisan que necesitan conexión (son transacciones). Franja ámbar
  "Sin conexión" arriba (`AvisoSinConexion`). Probado cortando la red de Firestore desde la consola.
- [x] **C. Más liviana:** cada pantalla (salvo la del mes) se descarga recién al abrirla (`lazy` en `App.jsx`), y
  Firebase y React van en archivos aparte (`codeSplitting` en `vite.config.js`). Nuestro código: ~50 kB; React
  ~257 kB; Firebase ~650 kB (no se puede achicar). La primera descarga pesa casi lo mismo, pero al publicar una
  versión nueva el celular solo baja lo que cambió.
- [x] **D. Preparar Firebase Hosting:** `firebase-tools` en el proyecto; `firebase.json` (publica `dist`, toda ruta →
  index.html, sin caché para index.html/sw.js/manifest, `assets/` con caché de un año) y `.firebaserc`
  (proyecto `app-gastos-pepe`). Scripts: `npm run publicar` (tests + build + hosting) y `npm run publicar:reglas`.
  Firebase ya tenía la sesión de Pepe iniciada. Prueba sin publicar (`--dry-run`) OK. Dirección: https://app-gastos-pepe.web.app
  Caché: todo `no-cache` salvo `assets/` (un año: sus nombres cambian en cada versión).
- [x] **E. Publicar e instalar:** publicada con `npm run publicar` el 2026-12-06 (Pepe lo pidió). Revisado: todas las
  direcciones abren, sin errores, sin montos de la planilla adentro. Instalada en el Android de Pepe con el login
  funcionando (`signInWithPopup` alcanzó, no hizo falta `signInWithRedirect`).

### Etapa 8: pasos (plan aprobado el 2026-12-05)

La planilla tiene 25 meses (Dic 24 a Dic 26), pero el armado cambió con el tiempo y tiene repetidos y subtotales.
Decisiones: traer **de Mayo 26 a Noviembre 26** (armado parejo), **cada gasto por separado**, todo como Pagado.
Diciembre 26 se arma en la app (está a medio pagar en la planilla). Los meses de 2025, quizás más adelante.

- [x] **A. Convertir:** `src/lib/importar.js` pasa "renglones" elegidos de la planilla a gastos de la app
  (origen manual, en pesos, pagados, cuotas en el nombre, categoría/casa/reparto por reglas de nombre). Con tests.
- [x] **B. Extraer:** los meses quedaron en `importacion/meses-2026.js` (fuera de Git). Saldo con Ina y Mauri igual
  que la planilla en todos los meses, salvo el "patio" de Ina en noviembre ($ 285.000, Pepe no sabe con qué va).
  Gastos: junio a septiembre iguales; octubre sin Camuzzi ni autocrédito repetidos; noviembre suma la tarjeta
  Mercado Pago (Pepe la pagó ese mes) y la planilla no; mayo no tiene cuadro para comparar.
- [x] **C. Guardar:** pantalla `/importar` (solo con `npm run dev`; no está en el menú). Guarda cada mes en una
  transacción y no toca los que ya existen. Al publicar, `vite.config.js` cambia los datos por una lista vacía
  (`datosImportacionVacio.js`), así los montos de la planilla nunca quedan dentro de la app publicada.
  Probado guardando los 7 meses como meses de prueba (2020) y borrándolos.
- [x] **D. Revisar:** importados el 2026-12-05. Anual 2026: $ 15.976.191,41 (mayo a noviembre), mes a mes igual
  a la tabla del paso B. Junio: Mauri $ 589.091,72 y saldo con Ina $ 2.899,35, igual que la planilla (centavos de redondeo).
  Quedan anotados en "Pendientes": el patio de Ina de noviembre y las compras que cayeron en "Otros".

### Etapa 7: pasos (plan aprobado el 2026-12-05)

| Paso | Qué | Estado |
|---|---|---|
| A | Cálculos con tests (`src/lib/anual.js`): por categoría y por mes, en pesos con el dólar de cada mes | ✅ |
| B | Leer el año: los 12 meses y sus gastos (los que no existen, vacíos) | ✅ |
| C | Pantalla "Anual" en el menú, con flechas de año y gráfico de barras apiladas por categoría (hecho a mano, sin librería) | ✅ probado en computadora y celular |
| D | Tabla por categoría y mes (lista en el celular); tocar un mes lo abre | ✅ probado en computadora y celular |

**Decisiones de la Etapa 7:**
- "Gasto" = **lo que salió de mi bolsillo**: todo lo que pagué yo, con el monto completo aunque se reparta.
  Lo que pagan Ina o Mauri no cuenta (igual que en "Falta pagar"). Monto real si está; si no, el estimado.
- Los dólares se pasan con el dólar de **cada mes**; si un mes no tiene, van aparte (`sinConvertir`).
- Categorías en el orden de `CATEGORIAS` (así cada una tiene siempre el mismo color).
- **Lectura (paso B):** `useAnio` lee una sola vez (no en tiempo real): una consulta por rango de id
  ("2027-01" a "2027-12") y una por cada mes que existe.
- **Gráfico (paso C):** barras apiladas hechas con divs (sin librería). Colores en `src/lib/coloresCategorias.js`:
  paleta **sin azul**, en un orden validado para daltonismo con el validador de la skill de gráficos
  (verde, aqua, naranja, violeta, rosa, amarillo, rojo). Cuatro colores tienen poco contraste con el blanco:
  por eso hay leyenda, detalle con nombres y (paso D) tabla. Pasar el mouse o tocar una columna muestra el
  detalle del mes abajo. `marcasDelEje` y `formatearCompacto` ("$ 1,5 M") en `anual.js`.
- **Tabla (paso D):** desde pantallas medianas, categorías × meses con montos exactos, columnas desde el primer
  hasta el último mes armado, primera columna fija al deslizar, el nombre de cada mes armado lleva a ese mes.
  En el celular, lista por categoría con el total del año y el % del año.

### Etapa 6: pasos (plan aprobado el 2026-12-05)

| Paso | Qué | Estado |
|---|---|---|
| A | Cálculos con tests (`src/lib/repartos.js`): parte de cada uno, resumen con Ina y con Mauri, gastos por casa | ✅ |
| B | Reglas de Firestore: casa, pagaQuien y reparto en plantilla, compras e items; alquiler de Mauri como cobro fijo. Publicar y probar | ✅ publicadas y probadas (21 casos) |
| C | Formulario de gasto fijo (y compra): casa, quién paga y reparto, con sugerencia según la casa | ✅ probado en computadora y celular |
| D | Preparar mes: copiar casa, pagaQuien y reparto a los items y sumar el alquiler de Mauri | ✅ probado en computadora |
| E | Pantalla "Resúmenes": servicios por casa, a cobrarle a Mauri (marcar cobrado), compartidos con Ina y saldo | ✅ probado en computadora y celular |

**Decisiones de la Etapa 6:**
- `reparto` dice **cuánto le toca a la otra persona**: `{ persona, porcentaje }` o `{ persona, monto }`
  (monto fijo en centavos, en la moneda del gasto, y nunca más que el total).
- Si pagué yo, la persona me debe su parte; si pagó ella, le debo la mía (total − su parte).
- `pagaQuien` que falta cuenta como "yo". Un gasto que paga una persona y se reparte con otra no entra en las cuentas.
- Sugerencias al elegir casa: Sauco → 100 % Mauri; Duraznillo → 50 % Ina.
- Los gastos que paga Ina o Mauri se ven en el mes con su etiqueta, pero **no suman en "Falta pagar"**.
- Montos en dólares sin cotización: no se suman y quedan en `sinDolar` para avisar.
- **Reglas** (publicadas el 2026-12-05): `casa`, `pagaQuien` y `reparto` son opcionales en gastos fijos e items;
  las compras aceptan solo `reparto`. `reparto` = persona (ina | mauri) y porcentaje (entero 1 a 100) **o** monto.
  `cobrosFijos`: nombre, persona (ina | mauri), monto en pesos y activo. El mes acepta `cobros` (lista de hasta 10:
  las reglas no pueden revisar cada elemento, lo hace la app al leer) y `cobradoMauri` (bool).
- **Formularios (paso C):** `src/lib/repartoFormulario.js` tiene PERSONAS, CASAS, la sugerencia y
  `prepararReparto` / `repartoAFormulario` / `describirReparto`. Está aparte de `repartos.js` para no armar un
  círculo de imports (gastoFijo → repartos → mes → gastoFijo); `repartos.js` los reexporta.
- El gasto fijo guarda siempre `pagaQuien` ("yo" si no se cambia); `casa` y `reparto` solo si tienen valor.
  Al editar, si se sacan, se borran con `deleteField()` (updateDoc solo cambia lo que se manda).
- Validación extra: si lo paga Ina o Mauri, el reparto tiene que ser con esa misma persona.
- Componente `CamposReparto`: lo usan el formulario de gasto fijo y el de compras (`soloReparto`).
  Las listas de gastos fijos y cuotas muestran "Sauco · 100 % a Mauri".
- **Preparar mes (paso D):** `armarMes` copia casa, pagaQuien y reparto del gasto fijo (de la compra, solo el reparto),
  solo si los tiene. Copia los cobros fijos activos a `mes.cobros` (sin id ni activo) y pone `cobradoMauri: false`.
  El preparador muestra "Cobros del mes" con casillas y "A cobrar".
- `calcularTotalesMes` saltea lo que paga otra persona (`loPagoYo` en mes.js).
- **Cobros fijos:** tarjeta "Cobros fijos" al final de Gastos fijos (`TarjetaCobros`, `useCobrosFijos`,
  `src/lib/cobroFijo.js`). `cobrosDelMes(mes)` descarta los cobros mal armados de un mes al leerlo.
- **Pantalla Resúmenes (paso E):** `/resumenes` y `/resumenes/2027-01`, cuarto ítem del menú. Muestra servicios
  por casa, "A cobrarle a Mauri" (cobros del mes + lo que me debe − lo que pagó él; botón "Marcar como cobrado" que
  guarda `cobradoMauri`) y "Compartidos con Ina" (dos columnas y saldo). Avisa si hay montos Estimado o dólares
  sin cotización. `EncabezadoMes` (flechas de mes) pasó a su archivo y recibe a qué dirección llevan;
  las direcciones están en `src/lib/direcciones.js`.
- **Datos reales en Firestore:** cobro fijo "Alquiler Sauco", Mauri, $ 500.000 (cargado al probar el paso D).

### Etapa 5: pasos (plan aprobado el 2026-12-05)

| Paso | Qué | Estado |
|---|---|---|
| A | Cálculos con tests (`src/lib/cuotas.js`): cuota de cada mes, primera cuota desde "la de este mes", último mes, proyección por tarjeta | ✅ |
| B | Reglas de Firestore: validar `compras` y aceptar items de compra (compraId, cuota, cuotas, vence null). Publicar y probar | ✅ publicadas y probadas (20 casos) |
| C | Pantalla "Cuotas" en el menú: lista, agregar, editar, desactivar (sin borrar) | ✅ probado en celular y computadora |
| D | Proyección de los próximos 6 meses por tarjeta | ✅ probado en celular y computadora |
| E | Preparador: sumar las cuotas del mes y avisar cuáles terminan | ✅ probado en computadora (enero 2027 con 3 compras de prueba) |

**Decisiones de la Etapa 5:**
- Se carga el **monto de cada cuota** (lo que dice el resumen), no el total: sin redondeos.
- Para compras que ya venían, el formulario pregunta "¿qué cuota pagás este mes?" y calcula `primeraCuota`
  (`primeraCuotaDesde`). Qué cuota cae en cada mes no se guarda: se calcula (`cuotaDelMes`).
- **Sin "cargo fijo mensual" (cuotas 0)**: se pisaba con los gastos fijos pagados con tarjeta (Netflix, Spotify).
  Se sacó de CLAUDE.md.
- Cada item de cuota guarda `compraId`, `cuota` y `cuotas` ("cuota 9 de 12") y `vence: null`: vence con el resumen.
- Las cuotas se suman **solo al preparar un mes nuevo**; cargar una compra no la agrega a un mes ya armado.
- El reparto de una compra queda para la Etapa 6.
- Las cuotas entran al mes como **Pendiente** (`montoReal` = monto de la cuota: ya se sabe cuánto es).
- En el preparador, el total sale de `armarMes` con los mismos datos que se guardan: nunca da distinto al mes creado.
- Dentro del resumen, cada cuota dice "Cuota 9 de 12" (y "la última" si termina).
- `fechas.js` ahora exporta `moverMes` y `mesesEntre`.
- **Reglas de compras** (publicadas el 2026-12-05): exactamente descripcion, categoria, tarjeta (solo tarjetas,
  función `esTarjeta`), moneda, montoCuota, cuotas (1 a 72), primeraCuota (AAAA-MM) y activo. Los items aceptan
  `origen: compra` con compraId, cuota (1..cuotas) y cuotas, pagados con tarjeta y con `vence: null`; los demás
  orígenes siguen necesitando día. `esItemMostrable` acepta `vence: null` solo con tarjeta.
- **Lección:** `texto.replace(a, b)` en JavaScript interpreta `$'` dentro de `b` ("lo que viene después") y
  rompió `firestore.rules` (terminaba en `$'`). Usar `replace(a, () => b)`. Ahora un test revisa que cada
  función de las reglas aparezca una sola vez y que las llaves estén parejas.
- **Pantalla Cuotas** (`/cuotas`, `/cuotas/nueva`, `/cuotas/:id`): `src/lib/compra.js` valida el formulario
  (`prepararCompra`, tests en `compra.test.js`), `src/hooks/useCompras.js` lee y guarda. La pregunta
  "¿qué cuota pagás en {mes}?" acepta **0** = la primera llega el mes que viene (compras con tarjeta del mes).
  Mientras se completa muestra primera y última cuota (`fechasDelFormulario`). Lista ordenada: en curso (las que
  terminan antes arriba), por empezar, terminadas, desactivadas. `Selector` y `Campo` pasaron a
  `src/components/CamposFormulario.jsx` (los usan los dos formularios).
- **Proyección** (abajo en la pantalla Cuotas): 6 meses desde el actual, cada tarjeta en su renglón (BBVA primero)
  y el total del mes (`totalDeLaProyeccion`: los dólares se pasan con el dólar de tarjeta de HOY, es una estimación).
  En verde "↓ $ X menos" cuando baja respecto del mes anterior. No aparece si no hay cuotas en esos meses.

### Etapa 4: pasos (plan aprobado el 2026-12-05)

| Paso | Qué | Estado |
|---|---|---|
| A | Cálculo con tests: último monto real como estimado, de dónde salió, dejar afuera lo destildado | ✅ |
| B | Guardar: la transacción que no duplica, con la lista elegida y los gastos del mes anterior | ✅ probado contra Firestore |
| C | Pantalla del preparador: casillas, origen de cada monto, total de lo tildado, "Crear {mes}" | ✅ probado en celular y computadora |
| D | Botón "Preparar {mes siguiente}" al pie del mes, solo si ese mes todavía no existe | ✅ probado |

**Etapa 4 terminada** y unida a `main`.

**Decisiones de la Etapa 4:**
- Reemplaza al botón simple "Armar este mes" (sirve también para el primer mes, sin mes anterior).
- **Estimado = monto real del mes anterior** del mismo gasto fijo (`proponerGastosDelMes` en `src/lib/mes.js`).
  Si allá seguía Estimado, no existía o cambió de moneda, usa el monto de la plantilla. La plantilla no cambia.
- La lista solo se tilda/destilda; un estimado que no convence se corrige después cargando el monto real.
- Cuotas de tarjeta (y aviso de cuotas que terminan) se suman en la Etapa 5; el alquiler de Mauri en la Etapa 6.
- Las reglas de Firestore no cambian: los items tienen la misma forma.
- `armarYGuardarMes` recibe `itemsMesAnterior` y `excluidos` de la pantalla (guarda lo mismo que se vio;
  además una transacción no puede leer colecciones). Solo mira el mes **inmediato anterior**: si ese mes
  un gasto quedó sin monto real, el siguiente vuelve al monto de la plantilla.
- **Preparador** (`src/components/mes/PrepararMes.jsx`): reemplazó a `ArmarMes`. Todo arranca tildado (se guardan
  los destildados); el total usa `calcularTotalesMes`; con cero tildados no deja crear. Si el mes anterior no
  está armado, avisa que los montos son los de la plantilla.
- **Botón "Preparar {mes siguiente}"** (verde, al pie de un mes armado, en `PantallaMes.jsx`): usa `useMesExiste`,
  que escucha solo el documento del mes siguiente (no sus gastos). Lleva a `/mes/AAAA-MM`, donde está el preparador.

### Etapa 3: pasos (plan aprobado el 2026-12-05)

| Paso | Qué | Estado |
|---|---|---|
| A | Cálculos del mes con tests (`src/lib/mes.js`): estado, monto que cuenta, pesos con el dólar del mes, totales | ✅ |
| B | Vencimientos agrupados (`armarVencimientos`): cuenta = vencimiento propio; tarjeta = "Resumen BBVA / MP" con un solo vencimiento | ✅ |
| C | Reglas de Firestore para `meses/{YYYY-MM}` e `items` (validar campos) + test de sincronía + publicar | ✅ publicadas y probadas (20 casos) |
| D | Botón "Armar este mes": copia los fijos activos como Estimado y guarda el dólar de tarjeta | ✅ probado (también 2 intentos a la vez: no duplica) |
| E | Pantalla Mes: totales, vencimientos por día con color de estado, flechas mes anterior / siguiente | ✅ probado en celular y computadora |
| F | Acciones: cargar monto real, marcar pagado, deshacer pago, editar el día de cada resumen | ✅ probado en celular y computadora |

**Etapa 3 terminada** y unida a `main`.

**Decisiones de la Etapa 3:**
- El estado **no se guarda**: cada item guarda `montoReal` (null o centavos) y `pagado` (bool), y
  `estadoDelItem` calcula Estimado / Pendiente / Pagado. (CLAUDE.md decía un campo `estado`: se cambió por esto.)
- El **día de vencimiento de cada resumen de tarjeta** se guarda en cada mes (`meses/{YYYY-MM}`), porque cambia
  de un mes a otro. Se edita desde la app; al armar un mes se copia del mes anterior si existe.
- En la Etapa 3 el mes se arma con un **botón simple**; en la Etapa 4 se reemplaza por "Preparar mes siguiente".
- Pagar un resumen de tarjeta marca como pagados todos sus gastos.
- Estado de un resumen: Pagado si todos sus gastos están pagados; Pendiente si todos tienen monto real
  (o están pagados); si no, Estimado. Un resumen sin día cargado va al final de la lista.
- **Reglas de los meses** (publicadas el 2026-12-05): id `AAAA-MM`; el mes tiene exactamente `dolarTarjeta`
  (null o centavos), `diasResumen` (solo `tarjeta-bbva` / `tarjeta-mp`, día 1-31) y `creadoEl` (timestamp).
  Cada item tiene `origen`, `nombre`, `categoria`, `moneda`, `montoEstimado`, `montoReal` (null o centavos > 0),
  `vence`, `medioPago`, `pagado`, y `gastoFijoId` **solo** si `origen` es `plantilla`. Mes e items se pueden borrar.
- **Armar el mes** (`armarYGuardarMes` en `src/hooks/useMes.js`): una transacción que revisa que el mes no
  exista, lee el mes anterior (para copiar `diasResumen`), llama a `armarMes` (pura, con tests) y guarda
  el mes y todos sus items juntos. Si ya existía, lanza `MesYaArmadoError` y no guarda nada.
- **Pantalla Mes** (`src/components/PantallaMes.jsx` + `src/components/mes/`): `/` es el mes actual y
  `/mes/AAAA-MM` cualquier otro (una dirección inválida vuelve a `/`). Totales arriba (`TotalesMes`),
  vencimientos abajo (`ListaVencimientos`), resúmenes desplegables con `<details>`, chips de estado (`EstadoChip`).
- **Mes sin dólar de tarjeta:** `calcularTotalesMes` devuelve los dólares aparte (`sinConvertir`) y la pantalla
  muestra "$ 40.000,00 + US$ 13,26" con `formatearPesosYDolares`. Antes "Falta pagar" daba $ 0 y escondía los dólares.
- Los meses de prueba se usan con ids `2098-12` / `2099-01` y se borran al terminar. Diciembre 2026 se armó
  para probar y se borró: **no hay ningún mes guardado todavía**.
- **Acciones del mes** (paso F): las funciones puras están en `src/lib/accionesMes.js` (tests en
  `accionesMes.test.js`); las escrituras en `src/hooks/useMes.js` (`actualizarItem`, `actualizarVariosItems`
  con `writeBatch`, `guardarDiaResumen` que toca solo `diasResumen.<tarjeta>`); la pantalla en
  `src/components/mes/AccionesMes.jsx`. Cada gasto y resumen se despliega tocándolo (`<details>`).
- **Marcar pagado sin monto real guarda el estimado como real** (así el historial dice cuánto se pagó).
  "Marcar pagado" usa lo que esté escrito en el campo, sin tener que guardar antes. Deshacer el pago
  vuelve a Pendiente y conserva el monto real. Dejar el monto real vacío vuelve a Estimado.
- Los gastos de tarjeta **no se pagan sueltos**: dentro del resumen solo se carga su monto real, y
  "Pagar resumen" los marca todos juntos (o "Deshacer pago" los desmarca todos).
- En `firestore.rules` las listas ahora son funciones (`esCategoria`, `esMoneda`, `esMedioPago`) que usan
  gastos fijos e items; el test de sincronía las lee de ahí y también chequea las tarjetas de `diasResumen`.

### Etapa 2: pasos

| Paso | Qué | Estado |
|---|---|---|
| A | Funciones de dinero en centavos (`src/lib/dinero.js`) con tests | ✅ |
| B | Validación de gasto fijo (`src/lib/gastoFijo.js`) con tests | ✅ |
| C | Reglas de Firestore que validan plantilla y `config/general` | ✅ publicadas (se re-publicaron el 2026-12-05, ver Decisiones) |
| D | Menú con React Router (`/` Mes, `/fijos` Gastos fijos) | ✅ probado en celular y computadora |
| E | Dólar de tarjeta editable | ✅ probado en computadora y celular ($ 1.525 guardado) |
| F | Lista de gastos fijos (lee Firestore, total en pesos) | ✅ probado en celular, pantalla mediana y computadora |
| G | Agregar y editar gasto fijo (desactivar en vez de borrar) | ✅ probado en celular y computadora |

### Paso E: cómo quedó
- `src/lib/config.js`: `prepararDolarTarjeta(texto)` devuelve `{ centavos, error }` (tests en `config.test.js`).
- `src/hooks/useConfig.js`: lee `config/general` en tiempo real y guarda con `setDoc(..., { merge: true })`.
  Si falla la lectura, el código de error de Firestore aparece en la consola del navegador (F12).
- `src/components/TarjetaDolar.jsx`: tarjeta en "Gastos fijos" con Editar / Guardar / Cancelar.
- Limitación conocida: sin conexión, "Guardando…" queda esperando hasta que vuelve internet.

### Paso F: cómo quedó
- `src/lib/gastoFijo.js`: `ordenarGastosFijos` (activos primero, por día y nombre), `calcularTotalFijos`
  (solo activos; dólares × dólar de tarjeta; si falta la cotización, `totalPesos` es null) y
  `esGastoFijoMostrable`. Tests en `totalFijos.test.js`.
- `src/hooks/useGastosFijos.js`: lee `plantilla` en tiempo real y descarta gastos mal formados (aviso en consola).
- `src/components/ListaGastosFijos.jsx`: total arriba; lista hasta 1024 px y tabla desde ahí
  (más angosta no entra al lado del menú).
- **Datos de ejemplo en Firestore:** Internet ($ 38.800, vence el 10, cuenta BBVA) y Netflix (US$ 13,26,
  vence el 15, Tarjeta MP). Se cargaron a mano para probar: Pepe puede corregirlos desde la app.
- Probado: las reglas rechazan montos con decimales, campos de más y gastos sin `activo`.

### Paso G: cómo quedó
- `src/lib/dinero.js`: `centavosATexto` (inversa de `textoACentavos`: 3880000 → "38.800").
- `src/lib/gastoFijo.js`: `FORMULARIO_VACIO`, `gastoAFormulario` y `nombreMedioPago` ("Cuenta BBVA" para cuentas).
- `src/hooks/useGastosFijos.js`: `crearGastoFijo` (con `activo: true`), `editarGastoFijo` (updateDoc: no toca
  `activo`, así editar no reactiva) y `cambiarActivoGastoFijo`. No hay borrar.
- `src/components/FormularioGastoFijo.jsx`: rutas `/fijos/nuevo` y `/fijos/:id`. Usa `<select>` nativo
  (en Android abre el selector del teléfono). Desactivar / Reactivar abajo, solo al editar.
- La lista: botón "Agregar gasto fijo" y cada fila abre la edición. El menú sigue marcado en `/fijos/...`.
- Casa, quién paga y reparto quedan para la Etapa 6 (las reglas todavía no los aceptan).

## Decisiones tomadas

- **Navegación:** React Router (`react-router` v7), `BrowserRouter` en `main.jsx`.
- **Categorías (lista fija):** Servicios, Casa, Suscripciones, Auto, Tarjetas, Personal, Otros.
- **Medios de pago:** se guarda el id: `tarjeta-bbva`, `tarjeta-mp`, `cuenta-mp`, `cuenta-bbva` (cada uno con tipo `tarjeta` o `cuenta`).
- **Configuración:** documento `usuarios/{uid}/config/general` (Firestore necesita un número par de segmentos).
- **Dólar de tarjeta** guardado en centavos (ej. $ 1.525 → `152500`).
- **Montos:** `textoACentavos` rechaza `1234.56` (punto como decimal es ambiguo); `1.234` = mil doscientos treinta y cuatro.
- **`activo`** no lo pone `prepararGastoFijo`: se agrega al crear, así editar no reactiva un gasto desactivado.
- **Reglas de Firestore:** solo el UID de Pepe. Las listas de categorías, monedas y medios están repetidas en `firestore.rules`; `src/lib/reglasFirestore.test.js` avisa si se desincronizan. Se publican con `npm run publicar:reglas` (Firebase CLI del proyecto), solo cuando Pepe lo pide.
- **Sin regla general con comodín** (sacada el 2026-12-07): cada colección tiene su regla con validación y lo demás
  queda negado. Una colección nueva necesita su regla; un test revisa que cada colección de `src/hooks/` la tenga.
- **Fuente Inter** como paquete (`@fontsource-variable/inter`), para que funcione sin conexión en la PWA.
- **`npx shadcn add` escribe mal el import de `cn`** (`from "cn"`) y agrega el paquete `cn` a package.json.
  Después de agregar un componente: corregir a `from "@/lib/utils"` y dejar package.json como estaba.
- **Reglas publicadas ≠ reglas del repo:** el 2026-12-05 la consola tenía las reglas por defecto (`if false`)
  y la app daba `permission-denied`. Se publicó `firestore.rules` del repo. Si vuelve a pasar, comparar ahí primero.
- **Firestore muestra los cambios antes de que el servidor los apruebe.** Un dato rechazado por las reglas
  aparece un instante en pantalla: lo que se lee de Firestore se valida antes de mostrarlo
  (ej. `esGastoFijoMostrable`), si no, un error de formato deja la pantalla en blanco.
- Paquetes que solo se usan al compilar (tailwind, shadcn, tw-animate-css, fuente, vitest) van en `devDependencies`.

## Para preparar otra computadora

1. `git clone https://github.com/pepeluquet/app-gastos.git` (queda en `main`; si hay una etapa en curso, `git switch` a su rama).
2. `npm install`.
3. Copiar `.env.example` como `.env.local` y completarlo con la config de la consola de Firebase
   (Configuración del proyecto → General → Tus apps → app web). `.env.local` no está en Git a propósito.
4. `npm test` (tienen que pasar 323) y `npm run dev`.
5. Entrar con Google: la sesión es por navegador y por puerto, hay que volver a loguearse.
6. Solo para publicar (`npm run publicar` / `npm run publicar:reglas`): `npx firebase login` una vez en esa compu.
7. Usar la misma versión de Node en todas las compus: con un npm distinto, `npm install` reescribe `package-lock.json`
   (ej. agrega o borra campos `libc`) sin que cambie nada de verdad.

## Pendientes anotados para más adelante

- Actualizar Node a 24 LTS en la compu de la oficina (tiene 22.15; Firebase pide >= 24.12 y la de casa ya usa un npm más nuevo).
- Tests automáticos de las reglas con el emulador de Firebase (requiere Java y Firebase CLI).
- El aviso del linter en `src/components/ui/button.jsx` (only-export-components) es normal de shadcn: se deja.
- Los errores `Cross-Origin-Opener-Policy` en la consola al loguearse vienen del popup de Google: inofensivos.
