# App de gastos de Pepe

App personal para planificar y controlar los gastos de cada mes. Reemplaza la planilla de Google Sheets "Control de cuentas", que hoy tiene una pestaña por mes copiada a mano.

El dueño es Christian ("Pepe"). Está aprendiendo a programar: explicá cada cambio en lenguaje simple, en español, y avanzá de a un paso por vez.

**Al empezar una sesión, leé `PROGRESO.md`:** dice en qué etapa y paso estamos, las decisiones ya tomadas y qué sigue. Actualizalo al cerrar cada paso.

## Cómo trabajamos

1. **Planificar:** antes de escribir código, contá en pocas líneas qué vas a hacer y qué archivos vas a tocar. Esperá el OK.
2. **Implementar:** un cambio chico por vez, en una rama de Git con nombre descriptivo (ej. `etapa-1-login`).
3. **Probar:** correr la app (`npm run dev`) y verificar que lo nuevo funciona y que lo anterior no se rompió. Los cálculos de dinero llevan tests.
4. **Revisar:** al terminar, resumí qué cambió y qué conviene que Pepe mire en el código para entenderlo.
5. **Guardar:** commit con mensaje claro en español. Nunca publicar (`firebase deploy`) sin que Pepe lo pida.

## Stack

- React + Vite
- Tailwind CSS + shadcn/ui (Motion solo para animaciones puntuales)
- Firebase: Auth con login de Google, Firestore, Hosting (plan gratuito Spark)
- PWA: instalable en el celular (Android) y usable en la computadora de la oficina
- Configuración de Firebase en variables de entorno `VITE_FIREBASE_*` dentro de `.env.local`, que nunca se sube a Git

## Diseño

- Prototipo aprobado: lienzo "App de gastos - prototipo" (pantallas de celular, computadora y resúmenes).
- Pensado primero para celular, y en pantalla ancha se acomoda con menú lateral y tablas.
- Color principal verde `#1E5E3A`, fondo `#F6F5F1`, tipografía Inter. Se puede usar azul (el "sin azul" de Pepe es solo para resúmenes y trabajos de la facultad).
- Colores de las tarjetas (decisión de Pepe, 2026-12-07): **Tarjeta BBVA azul `#001391`**, **Tarjeta 365 azul `#004B8D`** (la de Ina, 2026-12-08) y **Tarjeta Mercado Pago
  amarillo `#FFE600`**, en `MEDIOS_DE_PAGO` (`src/lib/gastoFijo.js`). Se usan de fondo (franja y etiqueta), nunca como
  color de letra: el amarillo sobre blanco no se lee. Las cuentas no llevan color.
- Estados con color: Estimado (gris), Pendiente (ámbar), Pagado (verde). Los totales del mes usan lo mismo:
  "Falta pagar" en ámbar suave y "Pagado" en verde suave.
- Colores con significado (2026-12-07), en `src/lib/colores.js`: cada color dice algo, no es adorno.
  - Categorías: pastilla con el color del gráfico anual, suave (`fondoDeCategoria`).
  - Personas: **Ina frambuesa `#e11d48`**, **Mauri violeta `#7c3aed`** (franja y título suave en Resúmenes).
    Cada casa lleva el color de quien la comparte: Sauco → Mauri, Duraznillo → Ina.
  - Los fondos suaves se arman con `mezclarConBlanco` y tienen test de contraste (letra 4,5 o más).
- Todo en español de Argentina.

## Formato de dinero

- Pesos: `$ 1.234.567,89` (punto de miles, coma decimal). Dólares: `US$ 13,26`.
- Guardar los montos en **centavos como números enteros** (ej. $1.234,56 → `123456`) para evitar errores de redondeo. Convertir solo al mostrar.
- Las fechas de mes se guardan como texto `YYYY-MM` (ej. `2027-01`).

## Conceptos clave

### El flujo central: preparar el mes siguiente
Pepe planifica el mes que viene antes de que empiece. El botón **"Preparar mes siguiente"** crea el mes nuevo copiando:
- todos los gastos fijos activos de la plantilla, con el último monto real como estimado;
- las cuotas de tarjeta que caen ese mes, calculadas solas (ej. "cuota 9 de 12");
- los cobros fijos (alquiler de Mauri).

Antes de crearlo, muestra la lista para destildar lo que no corresponde y avisa qué cuotas terminan.

### Estados de cada gasto del mes
- **Estimado:** copiado del mes anterior, todavía sin el monto real.
- **Pendiente:** ya tiene el monto real cargado, falta pagarlo.
- **Pagado:** al marcarlo, su monto se resta de "Falta pagar".

### Medios de pago
- **Tarjetas:** Tarjeta BBVA y Tarjeta Mercado Pago. Lo que se paga con tarjeta no aparece suelto en "a pagar": se suma al **resumen de esa tarjeta**, que es un solo vencimiento (ej. Resumen BBVA, vence el 8).
- **Cuentas:** Mercado Pago y BBVA (débito o transferencia). Cada gasto pagado así es un vencimiento propio.

### Pesos y dólares
- Cada gasto tiene moneda: ARS o USD. En dólares hoy: Netflix, Spotify y Microsoft (Tarjeta Mercado Pago).
- Se guarda el monto original en dólares y se muestra convertido con el **"dólar de tarjeta"**, una cotización que Pepe edita a mano (en octubre 2026 fue $1.525).
- Cada mes guarda la cotización que usó, así el historial no cambia si después se actualiza.

### Casas
- **Sauco:** la alquila Mauri. Todo lo que diga Sauco (Servicoop y Camuzzi) lo paga Mauri.
- **Duraznillo:** casa de Pepe e Ina. Todo lo de Duraznillo se reparte a la mitad con Ina.

### Repartos
Un gasto puede repartirse con una persona. Cada gasto guarda:
- `pagaQuien`: `yo`, `ina` o `mauri` (quién lo pagó en la realidad);
- `reparto`: con quién se reparte y cuánto le toca: porcentaje (ej. 50 %) o monto fijo (ej. Internet: le tocan $15.000 de $38.800 a Ina).

Reglas actuales:
| Gasto | Reparto |
|---|---|
| Todo lo de Sauco | 100 % Mauri |
| Todo lo de Duraznillo | 50 % Ina |
| Netflix y Prime | 50 % Mauri |
| Aldana | 50 % Ina |
| Internet | monto fijo $15.000 a Ina |
| Patente Kicks | 50 % Ina |
| Patente Suran | 100 % Pepe |
| Autocrédito | 100 % Pepe |

### Resúmenes
0. **Resumen general** (arriba): sueldo + ANSES + Mauri + otros cobros − otros pagos ± saldo acumulado con Ina
   (se puede sacar de la cuenta) − total del mes = cuánto sobra o falta. Era el cuadro de la planilla.
1. **Servicios por casa:** Servicoop y Camuzzi de Sauco y de Duraznillo, con totales.
2. **A cobrarle a Mauri:** alquiler ($500.000) + todo lo de Sauco + su parte de Netflix y Prime. Botón "Marcar como cobrado".
3. **Compartidos con Ina:** dos columnas, "Pagué yo, le toca a Ina" y "Pagó Ina, me toca a mí", y el **saldo del mes** (quién le debe a quién y cuánto).

### Aldana y el aguinaldo
Aldana cobra por hora (ej. 24 horas × $13.000). En **junio y diciembre** se suma el aguinaldo: la mitad del mejor mes del semestre. La app debería sugerir ese monto calculándolo con los meses anteriores.

### Inversiones (más adelante)
Seguimiento manual de dos fondos, **FIMA** y **Cocos**: fecha y monto, para ver cómo evolucionan.

## Modelo de datos (Firestore)

Todo cuelga de `usuarios/{uid}`; las reglas solo permiten leer y escribir los datos propios.

```
usuarios/{uid}
  config            → dolarTarjeta, tarjetas, cuentas, casas, personas
  plantilla/{id}    → gasto fijo: nombre, categoria, moneda, montoEstimado,
                      diaVencimiento, medioPago, casa?, pagaQuien, reparto?, activo
  compras/{id}      → compra en cuotas: descripcion, categoria, tarjeta, moneda, montoCuota,
                      cuotas (1 o más), primeraCuota (YYYY-MM), activo, reparto?
                      (los cargos fijos con tarjeta van en la plantilla, no acá)
  cobrosFijos/{id}  → ej. alquiler de Mauri
  meses/{YYYY-MM}   → dolarTarjeta usado, diasResumen (día de vencimiento de cada
                      resumen de tarjeta), creadoEl, cobradoMauri,
                      resumenGeneral? { sueldo, anses, incluirIna, otros: [{ id, detalle,
                      tipo: cobro | pago, monto }] }
    items/{id}      → origen (plantilla | compra | manual), gastoFijoId?, compraId?,
                      cuota? y cuotas? (ej. 9 de 12, solo las de compra), nombre,
                      categoria, moneda, montoEstimado, montoReal (null = Estimado),
                      vence (null en las cuotas: vencen con el resumen), medioPago,
                      pagado, casa?, pagaQuien, reparto?
                      (el estado no se guarda: sale de montoReal y pagado)
  inversiones/{id}  → fondo (FIMA | Cocos), fecha, monto
```

## Etapas

1. **Base:** proyecto React + Vite + Tailwind + shadcn/ui, login con Google, reglas de Firestore, pantalla vacía del mes.
2. **Gastos fijos:** plantilla en pesos y dólares, dólar de tarjeta editable.
3. **Vista del mes:** vencimientos, estados, totales (falta pagar, pagado, total, cada tarjeta).
4. **Preparar mes siguiente.**
5. **Compras en cuotas** con proyección de próximos meses.
6. **Casas y repartos:** resúmenes de Mauri, Ina y servicios por casa.
7. **Resumen anual:** gasto por categoría mes a mes, en barras.
8. **Importar el historial** desde la planilla de Google Sheets.
9. **PWA y publicación** en Firebase Hosting.
10. **Extras:** aguinaldo de Aldana, inversiones FIMA y Cocos.
