# ETAPA 6 — Edición de gastos y fechas consistentes

Dos mejoras pequeñas sobre lo ya implementado: permite corregir un gasto desde la app y aplica el
formato de fecha configurado al detalle de venta, que se había quedado con un formato fijo.

## Edición de gastos

- Botón de lápiz en cada fila de `/gastos` que abre `/gastos/[id]/editar`.
- `components/expenses/expense-form.tsx` acepta `mode: 'create' | 'edit'` y un gasto `initial`.
  En modo edición precarga concepto, importe, categoría y descripción; pide confirmación antes de
  guardar y vuelve al historial al terminar.
- `services/expenses.service.ts` añade `getExpense()` y `updateExpense()`. La actualización valida
  concepto (1–150 caracteres), importe (centavos enteros positivos), categoría y descripción
  (≤500 caracteres), conserva `createdAt` y renueva `updatedAt` con `serverTimestamp()`.

No fue necesario tocar `firebase/firestore.rules`: las reglas ya permiten `update` en `expenses`
siempre que se envíe el documento completo. Las ventas, los cobros y los clientes siguen sin poder
borrarse ni reescribirse, para proteger el historial financiero.

## Formato de fecha

`app/ventas/[id].tsx` usaba `toLocaleString('es-MX', …)` con un formato fijo. Ahora usa
`useDateFormat()`, igual que el resto de pantallas: la fecha respeta la preferencia guardada en
Configuración y la hora se muestra aparte con formato local de 24 horas.

## Cambios de código

- `services/expenses.service.ts`: lectura y actualización de gastos.
- `components/expenses/expense-form.tsx`: formulario reutilizable en alta y edición.
- `app/gastos/nuevo.tsx`: pasa `mode="create"`.
- `app/gastos/[id]/editar.tsx`: pantalla de edición.
- `app/gastos/_layout.tsx`: registra la pantalla de edición en el `Stack`.
- `app/gastos/index.tsx`: acción de editar por gasto.
- `app/ventas/[id].tsx`: formato de fecha configurado.

## Comprobaciones

```bash
npm run typecheck
npm run lint
npx expo-doctor
```

## Cómo probar

1. Registra un gasto y pulsa el lápiz de esa fila.
2. Cambia concepto, importe, categoría y descripción; guarda y confirma.
3. Vuelve al historial: los cambios deben aparecer y el total del periodo debe recalcularse.
4. Verifica en Firestore que `createdAt` se conserva y `updatedAt` cambia.
5. En Configuración cambia el formato de fecha, guarda y abre el detalle de una venta: la fecha
   debe mostrar el formato elegido.
6. Comprueba que eliminar un gasto sigue funcionando y que las ventas/cobros no ofrecen opción de
   borrado.
