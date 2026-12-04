# Pruebas de carga con k6

## Prueba equivalente en JMeter

Planes equivalentes a los escenarios de k6:

- `minimarket-jmeter-catalogo-100.jmx`: catálogo con 100 usuarios durante 2 minutos.
- `minimarket-jmeter-login-100.jmx`: login con 100 usuarios durante 2 minutos.
- `minimarket-jmeter-turnos-100.jmx`: turnos con 100 usuarios durante 2 minutos.
- `minimarket-jmeter-write.jmx`: escritura controlada con 10 usuarios durante 60 segundos y limpieza.
- `minimarket-jmeter.jmx`: carga mixta de catálogo, login y turnos.

El archivo `minimarket-jmeter.jmx` también contiene el grupo de escritura controlada. Está deshabilitado inicialmente para evitar escrituras accidentales; actívalo solo cuando quieras ejecutar ese escenario. Para comparar con k6, ejecuta un grupo de lectura a la vez. Si dejas los tres grupos de lectura activos, realizarás una carga mixta de hasta 300 usuarios.

El archivo `minimarket-jmeter.jmx` contiene tres grupos de hilos independientes:

- catálogo: 20 usuarios, subida de 30 segundos y duración de 2 minutos;
- login: 20 usuarios, subida de 30 segundos y duración de 2 minutos;
- turnos: 20 usuarios, subida de 30 segundos y duración de 2 minutos.

Antes de ejecutar, abre el `.jmx` en JMeter y cambia las variables `SUPABASE_HOST` y `SUPABASE_ANON_KEY` por las credenciales de `minimarket_test`. `SUPABASE_HOST` debe ser solo el dominio, por ejemplo `abc123.supabase.co`, sin `https://`. También puedes ejecutarlo en modo no gráfico desde PowerShell:

```powershell
jmeter -n -t .\performance\minimarket-jmeter.jmx -JSUPABASE_HOST="TU-PROYECTO.supabase.co" -JSUPABASE_ANON_KEY="TU_ANON_KEY" -l .\performance\resultado-jmeter.jtl -e -o .\performance\reporte-jmeter
```

El reporte HTML se genera en `performance/reporte-jmeter`. No ejecutes esta prueba contra producción. Para una primera ejecución puedes mantener los 20 usuarios; luego documentaremos los resultados en el Excel y Word.

## Escritura controlada en JMeter

El archivo `minimarket-jmeter-write.jmx` crea una venta y su detalle usando 10 usuarios durante 60 segundos. Después elimina el detalle y la venta de cada iteración, por lo que no debe dejar registros de prueba permanentes.

Ábrelo en JMeter, configura `SUPABASE_HOST`, `SUPABASE_ANON_KEY` y `TEST_USERNAME`, y ejecuta con el botón verde. Verifica que la tabla `Summary Report` tenga `Error %` igual a `0.00%` y que no queden registros creados por la prueba.

## Estrés y permanencia

El plan principal `minimarket-jmeter.jmx` funciona como carga mixta porque ejecuta los tres grupos al mismo tiempo. Para una prueba de estrés, cambia temporalmente en cada grupo `Number of Threads` a `50`, `Ramp-up` a `60` y `Duration` a `180`. Para una prueba de permanencia, conserva 20 usuarios y cambia `Duration` a `900` segundos. Guarda cada resultado con un nombre diferente para no sobrescribir la evidencia base.

Estas pruebas apuntan únicamente a la base aislada `minimarket_test`. No las ejecutes contra la base de producción.

## Requisitos

- Tener `k6` instalado.
- Usar la URL y la clave anónima de `minimarket_test`.

## Prueba del catálogo (lectura)

PowerShell:

```powershell
$env:SUPABASE_URL="https://TU-PROYECTO.supabase.co"
$env:SUPABASE_ANON_KEY="TU_ANON_KEY"
k6 run .\performance\catalogo-load.js
```

## Prueba de login (lectura)

```powershell
$env:TEST_USERNAME="cliente_test"
$env:TEST_PASSWORD="1234"
k6 run .\performance\login-load.js
```

## Prueba de turnos (lectura)

```powershell
$env:TEST_USERNAME="empleado_test"
k6 run .\performance\turnos-load.js
```

El script resuelve automáticamente el `id_empleado` asociado a `empleado_test` y consulta la programación anual de turnos.

## Prueba controlada de escritura de pedidos

Esta prueba crea una venta y un detalle de venta, valida las respuestas y elimina inmediatamente los registros creados. No actualiza el stock ni crea repartos.

```powershell
$env:TEST_USERNAME="cliente_test"
k6 run .\performance\pedido-write-load.js
```

## Interpretación inicial

- `http_req_failed < 1%`: la API no debe presentar una tasa significativa de errores.
- Catálogo: `p(95) < 800 ms` y `p(99) < 1500 ms`.
- Login: `p(95) < 1000 ms` y `p(99) < 2000 ms`.
- `checks > 99%`: las respuestas deben cumplir los checks funcionales.

La primera ejecución es deliberadamente conservadora. Si pasa, se puede aumentar gradualmente el objetivo máximo de VUs y luego preparar pruebas controladas de escritura.
