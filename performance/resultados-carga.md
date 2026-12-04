# Resultados de pruebas de carga

## Ambiente

- Base utilizada: `minimarket_test`.
- Herramienta: k6.
- Tipo de operación: lecturas sobre Supabase REST.
- No se ejecutaron ventas, pedidos ni operaciones de escritura.

## Catálogo — 50 usuarios virtuales

- Duración: 2 minutos.
- Solicitudes: 4.736.
- Errores HTTP: 0%.
- Checks exitosos: 100%.
- Tiempo promedio: 270,64 ms.
- Percentil 95: 277,13 ms.
- Percentil 99: 601,71 ms.

## Login — 50 usuarios virtuales

- Duración: 2 minutos.
- Solicitudes: 4.709.
- Errores HTTP: 0%.
- Checks exitosos: 100%.
- Tiempo promedio: 276,29 ms.
- Percentil 95: 311,8 ms.
- Percentil 99: 999,98 ms.

## Conclusión

Las pruebas superaron los umbrales definidos. El ambiente de prueba soportó 100 usuarios virtuales concurrentes en catálogo, login y turnos sin errores funcionales ni HTTP. La consulta de turnos presentó un p95 de 291,05 ms y un p99 de 754,8 ms, manteniéndose dentro de los límites configurados.

## Turnos — 100 usuarios virtuales

- Duración: 2 minutos.
- Solicitudes: 9.362.
- Errores HTTP: 0%.
- Checks exitosos: 100%.
- Tiempo promedio: 285,73 ms.
- Percentil 95: 291,05 ms.
- Percentil 99: 754,8 ms.

## Escritura controlada de pedidos — 10 usuarios virtuales

- Duración: 1 minuto.
- Iteraciones completadas: 300.
- Solicitudes: 1.204.
- Errores HTTP: 0%.
- Checks exitosos: 100%.
- Creaciones de venta y detalle validadas: 300 de cada una.
- Limpiezas de venta y detalle validadas: 300 de cada una.
- Tiempo p95 de creación de venta: 272,84 ms.
- Tiempo p95 de creación de detalle: 273,11 ms.
- Stock: no modificado.
