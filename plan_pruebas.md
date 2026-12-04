# Plan y matriz de pruebas — MiniMarketWeb

## 1. Objetivo

Verificar que los módulos principales del sistema funcionen correctamente, que respeten los roles definidos y que la aplicación soporte una carga representativa antes de la entrega final.

## 2. Ambiente de pruebas

- Aplicación: MiniMarketWeb en ambiente local.
- Base de datos: proyecto aislado de Supabase `minimarket_test`.
- Usuarios de prueba: `admin_test`, `empleado_test`, `cajero_test`, `repartidor_test` y `cliente_test`.
- Herramientas: Vitest, React Testing Library, navegador Chrome y Grafana k6.
- Regla de seguridad: no ejecutar pruebas de escritura contra producción.

## 3. Tipos de prueba

- **Unitarias:** validan funciones y estados aislados.
- **Integración:** validan la interacción entre componentes, servicios y datos.
- **Flujo funcional:** validan recorridos completos de usuario dentro de la aplicación.
- **Smoke test:** confirma que la aplicación arranca y que los módulos críticos responden.
- **Carga:** mide el comportamiento con usuarios virtuales concurrentes.
- **Escritura controlada:** crea datos temporales, valida el resultado y los elimina.
- **Seguridad funcional:** comprueba que cada rol acceda únicamente a sus rutas y operaciones.

## 4. Inventario automatizado existente

La suite automatizada contiene 18 archivos y 233 pruebas aprobadas:

- Unitarias: `test/unit/` — 8 archivos.
- Integración: `test/integration/` — 7 archivos.
- Flujos funcionales: `test/e2e/` — 3 archivos ejecutados en Vitest/jsdom.

Los flujos `e2e` actuales son pruebas funcionales simuladas; la validación visual en navegador se registra aparte como smoke test.

## 5. Matriz de pruebas

| Código | Sprint / módulo | Historia relacionada | Escenario | Resultado esperado | Evidencia / estado |
|---|---|---|---|---|---|
| P-001 | S1 Usuarios | Autenticación | Ingresar con credenciales válidas | El usuario inicia sesión y recibe su perfil | `flujoLogin.e2e.test.jsx` — Aprobada |
| P-002 | S1 Usuarios | Autenticación | Ingresar con credenciales inválidas | Se rechaza el acceso y se muestra un mensaje | `authFlow.integration.test.jsx` — Aprobada |
| P-003 | S1 Roles | Control de acceso | Acceder a una ruta permitida por rol | La ruta carga correctamente | `roles.test.js` — Aprobada |
| P-004 | S1 Roles | Control de acceso | Intentar acceder a una ruta restringida | Se bloquea o redirige al usuario | `ProtectedRoute.integration.test.jsx` — Aprobada |
| P-005 | S1 Perfil | Gestión de usuario | Consultar y actualizar perfil | Los datos se muestran y guardan correctamente | `perfil.test.jsx` — Aprobada |
| P-006 | S2 Productos | Gestión de productos | Consultar productos del catálogo | Se devuelve una lista válida de productos | `catalogo-load.js` — Aprobada |
| P-007 | S2 Inventario | Control de stock | Consultar existencias de productos | Se muestra el stock disponible | Prueba funcional — Aprobada |
| P-008 | S2 Inventario | Alertas de stock | Consultar un producto con stock bajo | Se identifica el nivel bajo de stock | Prueba funcional — Por documentar |
| P-009 | S3 Ventas | Carrito | Agregar, quitar y calcular productos | El total se calcula correctamente | `useCartStore.test.js`, `flujoCarrito.e2e.test.jsx` — Aprobada |
| P-010 | S3 Ventas | POS / venta | Crear una venta temporal | Se registra `venta` y devuelve `id_venta` | `pedido-write-load.js` — Aprobada |
| P-011 | S3 Ventas | Detalle de venta | Crear el detalle de un pedido | Se registra `detalle_venta` asociado a la venta | `pedido-write-load.js` — Aprobada |
| P-012 | S3 Ventas | Pago | Seleccionar método de pago | La venta conserva el método elegido | Prueba funcional — Por documentar |
| P-013 | S4 Clientes | Registro | Registrar un cliente nuevo | El cliente puede iniciar sesión | `flujoRegistro.e2e.test.jsx` — Aprobada |
| P-014 | S4 E-commerce | Compra en línea | Completar carrito y confirmar pedido | Se crea el pedido y se redirige al historial | `carritoLealtad.integration.test.js` — Aprobada |
| P-015 | S4 E-commerce | Promociones | Aplicar una promoción al carrito | El precio final refleja el descuento | `promocionesCarrito.integration.test.js` — Aprobada |
| P-016 | S5 Delivery | Gestión de pedidos | Consultar pedidos del cliente | Se muestran sus pedidos y estados | Prueba funcional — Por documentar |
| P-017 | S5 Delivery | Repartos | Consultar pedidos asignados al repartidor | Se muestran los repartos correspondientes | Prueba funcional — Por documentar |
| P-018 | S5 Devoluciones | Solicitud de devolución | Solicitar devolución de un detalle válido | La solicitud queda registrada | `devolucionesService.integration.test.js` — Aprobada |
| P-019 | S5 Devoluciones | Reembolso | Validar una devolución aprobada | Se aplica el tipo de reembolso configurado | Prueba funcional — Por documentar |
| P-020 | S6 Recursos humanos | Turnos | Consultar turnos del empleado | Se muestran los turnos del período | `turnos-load.js` — Aprobada |
| P-021 | S6 Recursos humanos | Intercambio | Solicitar intercambio de turno | Se muestra confirmación sin error de JavaScript | Smoke test navegador — Aprobada |
| P-022 | S6 Asistencia | Registro de asistencia | Registrar entrada y salida | Se guardan los horarios del empleado | Prueba funcional — Por documentar |
| P-023 | S7 Fidelización | Puntos | Registrar puntos por compra | Se actualiza el saldo del cliente | `lealtadService.test.js`, `lealtadService.integration.test.js` — Aprobada |
| P-024 | S7 Recompensas | Canje | Canjear una recompensa válida | Se descuentan los puntos correspondientes | Prueba funcional — Por documentar |
| P-025 | S7 Promociones | Administración | Crear y consultar promoción | La promoción queda disponible para aplicar | `promocionesService.test.js` — Aprobada |
| P-026 | S8 Reportes | Reportes | Generar reporte de ventas o productos | Se devuelve información consistente | `reporteService.test.js` — Aprobada |
| P-027 | S8 Integración | Carga catálogo | Ejecutar 100 VUs durante 2 minutos | 0% de errores y p95 menor a 800 ms | `resultado-catalogo-100.json` — Aprobada |
| P-028 | S8 Integración | Carga login | Ejecutar 100 VUs durante 2 minutos | 0% de errores y p95 menor a 1000 ms | `resultado-login-100.json` — Aprobada |
| P-029 | S8 Integración | Carga turnos | Ejecutar 100 VUs durante 2 minutos | 0% de errores y p95 menor a 1000 ms | `resultado-turnos-100.json` — Aprobada |
| P-030 | S8 Integración | Escritura controlada | Crear y limpiar pedidos con 10 VUs | Se crean y eliminan ventas/detalles sin alterar stock | `resultado-pedido-write-10.json` — Aprobada |
| P-031 | S8 Seguridad | Roles | Probar rutas de empleado, cliente y repartidor con roles distintos | El acceso se limita según el perfil | `ProtectedRoute.integration.test.jsx` — Aprobada |
| P-032 | S8 Seguridad | Datos sensibles | Verificar que las claves de servicio no estén en el frontend | Solo se utiliza la clave anónima en el cliente | Revisión manual — Pendiente |

## 6. Resultados de carga registrados

| Prueba | Usuarios virtuales | Solicitudes | Errores | Checks | P95 |
|---|---:|---:|---:|---:|---:|
| Catálogo | 100 | 9.464 | 0% | 100% | 285,96 ms |
| Login | 100 | 9.509 | 0% | 100% | 276,40 ms |
| Turnos | 100 | 9.362 | 0% | 100% | 291,05 ms |
| Escritura controlada | 10 | 1.204 | 0% | 100% | 272,84 ms venta / 273,11 ms detalle |

## 7. Criterios de aceptación

- Las pruebas críticas deben finalizar sin errores no controlados.
- Las rutas deben respetar el rol autenticado.
- Las pruebas de carga deben mantener `http_req_failed < 1%`.
- Catálogo, login y turnos deben mantener su p95 dentro de los umbrales definidos.
- La prueba de escritura debe limpiar sus datos temporales y no modificar el stock.
- La suite automatizada debe mantenerse en 233 pruebas aprobadas o aumentar sin regresiones.

## 8. Pendientes antes de la entrega

- Ejecutar y registrar la revisión de lint.
- Completar las pruebas funcionales pendientes de inventario, pagos, delivery, asistencia, recompensas y reembolsos.
- Revisar manualmente las rutas protegidas con cada cuenta de prueba.
- Adjuntar capturas de resultados y conservar los JSON generados por k6 como evidencias.
