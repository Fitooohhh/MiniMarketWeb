-- MiniMarket - datos ficticios para minimarket_test
-- Ejecutar despues de schema_test.sql.
-- Todas las credenciales de este archivo son de prueba.

BEGIN;

SET search_path TO public;

-- Usuarios base para probar cada rol de la aplicacion.
INSERT INTO public.usuario (usuario, contrasena, rol, nombre, telefono)
VALUES
  ('admin_test', '1234', 'admin', 'Administrador de Pruebas', '70000001'),
  ('empleado_test', '1234', 'empleado', 'Empleado de Pruebas', '70000002'),
  ('cajero_test', '1234', 'cajero', 'Cajero de Pruebas', '70000003'),
  ('repartidor_test', '1234', 'repartidor', 'Repartidor de Pruebas', '70000004'),
  ('cliente_test', '1234', 'cliente', 'Cliente de Pruebas', '70000005')
ON CONFLICT (usuario) DO UPDATE SET
  contrasena = EXCLUDED.contrasena,
  rol = EXCLUDED.rol,
  nombre = EXCLUDED.nombre,
  telefono = EXCLUDED.telefono;

-- Empleados relacionados con los usuarios anteriores.
INSERT INTO public.empleado (nombre, direccion, telefono, fecha_ingreso, rol, id_usuario, tipo_cargo)
SELECT u.nombre, 'Direccion de pruebas', u.telefono, CURRENT_DATE, u.rol, u.id_usuario,
       CASE u.usuario
         WHEN 'admin_test' THEN 'admin'
         WHEN 'cajero_test' THEN 'cajero'
         WHEN 'repartidor_test' THEN 'repartidor'
         ELSE 'vendedor'
       END
FROM public.usuario u
WHERE u.usuario IN ('admin_test', 'empleado_test', 'cajero_test', 'repartidor_test')
ON CONFLICT (id_usuario) DO UPDATE SET
  nombre = EXCLUDED.nombre,
  telefono = EXCLUDED.telefono,
  rol = EXCLUDED.rol,
  tipo_cargo = EXCLUDED.tipo_cargo;

-- Niveles y programa de fidelizacion.
INSERT INTO public.programa_lealtad (nombre, puntos_por_dolar, puntos_minimos_canje, activo)
SELECT 'Programa de Pruebas', 0.5, 50, true
WHERE NOT EXISTS (
  SELECT 1 FROM public.programa_lealtad WHERE nombre = 'Programa de Pruebas'
);

INSERT INTO public.nivel_cliente (nombre, puntos_minimos, beneficios, multiplicador_puntos, descuento_especial)
SELECT v.nombre, v.puntos_minimos, v.beneficios, v.multiplicador, v.descuento
FROM (VALUES
  ('Bronce Test', 0, 'Nivel inicial', 1.0::numeric, 0::numeric),
  ('Plata Test', 100, 'Descuento del 5%', 1.2::numeric, 5::numeric),
  ('Oro Test', 300, 'Descuento del 10%', 1.5::numeric, 10::numeric)
) AS v(nombre, puntos_minimos, beneficios, multiplicador, descuento)
WHERE NOT EXISTS (
  SELECT 1 FROM public.nivel_cliente n WHERE n.nombre = v.nombre
);

-- Cliente principal para los flujos manuales.
INSERT INTO public.cliente (nombre, tipo, ci_ruc, direccion, telefono, credito, id_usuario, id_nivel_actual, puntos_acumulados)
SELECT 'Cliente de Pruebas', 'Regular', 'TEST-00001', 'Direccion de pruebas', u.telefono, 0,
       u.id_usuario,
       (SELECT id_nivel FROM public.nivel_cliente WHERE nombre = 'Bronce Test' LIMIT 1),
       120
FROM public.usuario u
WHERE u.usuario = 'cliente_test'
  AND NOT EXISTS (
    SELECT 1 FROM public.cliente c WHERE c.id_usuario = u.id_usuario
  );

-- Clientes adicionales para pruebas concurrentes y reportes.
INSERT INTO public.usuario (usuario, contrasena, rol, nombre, telefono)
SELECT 'cliente_carga_' || lpad(gs::text, 3, '0'), '1234', 'cliente',
       'Cliente Carga ' || lpad(gs::text, 3, '0'),
       '710' || lpad(gs::text, 5, '0')
FROM generate_series(1, 100) AS gs
ON CONFLICT (usuario) DO NOTHING;

INSERT INTO public.cliente (nombre, tipo, ci_ruc, direccion, telefono, credito, id_usuario, id_nivel_actual, puntos_acumulados)
SELECT u.nombre, 'Regular', 'CARGA-' || right(u.usuario, 3),
       'Direccion Carga ' || right(u.usuario, 3), u.telefono, 0,
       u.id_usuario,
       (SELECT id_nivel FROM public.nivel_cliente WHERE nombre = 'Bronce Test' LIMIT 1),
       0
FROM public.usuario u
WHERE u.usuario LIKE 'cliente_carga_%'
  AND NOT EXISTS (
    SELECT 1 FROM public.cliente c WHERE c.id_usuario = u.id_usuario
  );

-- Cien productos ficticios con stock y fechas de vencimiento variadas.
INSERT INTO public.producto (codigo, nombre, categoria, precio, fecha_vencimiento, stock)
SELECT 'CARGA-' || lpad(gs::text, 3, '0'),
       'Producto de Carga ' || lpad(gs::text, 3, '0'),
       (ARRAY['Abarrotes', 'Bebidas', 'Lacteos', 'Limpieza', 'Panaderia'])[1 + ((gs - 1) % 5)],
       round((2 + random() * 48)::numeric, 2),
       CURRENT_DATE + (30 + (gs % 365)),
       50 + (gs % 150)
FROM generate_series(1, 100) AS gs
WHERE NOT EXISTS (
  SELECT 1 FROM public.producto p
  WHERE p.codigo = 'CARGA-' || lpad(gs::text, 3, '0')
);

-- Un producto vencido para validar reportes y filtros.
INSERT INTO public.producto (codigo, nombre, categoria, precio, fecha_vencimiento, stock)
SELECT 'TEST-VENCIDO', 'Producto Vencido de Pruebas', 'Lacteos', 8.50, CURRENT_DATE - 10, 12
WHERE NOT EXISTS (
  SELECT 1 FROM public.producto WHERE codigo = 'TEST-VENCIDO'
);

INSERT INTO public.inventario (id_producto, cantidad, fecha_ingreso)
SELECT p.id_producto, p.stock, CURRENT_DATE
FROM public.producto p
WHERE (p.codigo LIKE 'CARGA-%' OR p.codigo = 'TEST-VENCIDO')
  AND NOT EXISTS (
    SELECT 1 FROM public.inventario i WHERE i.id_producto = p.id_producto
  );

-- Proveedor y orden de compra de prueba.
INSERT INTO public.proveedor (nombre, contacto, telefono, direccion)
SELECT 'Proveedor Test', 'Contacto Test', '72000001', 'Direccion Proveedor Test'
WHERE NOT EXISTS (
  SELECT 1 FROM public.proveedor WHERE nombre = 'Proveedor Test'
);

INSERT INTO public.orden_compra (id_proveedor, estado)
SELECT p.id_proveedor, 'recibida'
FROM public.proveedor p
WHERE p.nombre = 'Proveedor Test'
  AND NOT EXISTS (
    SELECT 1 FROM public.orden_compra o WHERE o.estado = 'recibida' AND o.id_proveedor = p.id_proveedor
  );

INSERT INTO public.detalle_orden (id_orden, id_producto, cantidad)
SELECT o.id_orden, p.id_producto, 50
FROM public.orden_compra o
JOIN public.proveedor pr ON pr.id_proveedor = o.id_proveedor
JOIN public.producto p ON p.codigo = 'CARGA-001'
WHERE pr.nombre = 'Proveedor Test'
  AND o.estado = 'recibida'
  AND NOT EXISTS (
    SELECT 1 FROM public.detalle_orden d WHERE d.id_orden = o.id_orden
  );

-- Promocion simple.
INSERT INTO public.promocion (id_producto, fecha_inicio, fecha_fin, descuento, tipo_promocion)
SELECT p.id_producto, CURRENT_DATE - 1, CURRENT_DATE + 30, 10, 'simple'
FROM public.producto p
WHERE p.codigo = 'CARGA-001'
  AND NOT EXISTS (
    SELECT 1 FROM public.promocion pr WHERE pr.id_producto = p.id_producto AND pr.tipo_promocion = 'simple'
  );

-- Promocion avanzada y cupon de prueba.
INSERT INTO public.promocion_avanzada (
  nombre, tipo, descripcion, condiciones, fecha_inicio, fecha_fin,
  limite_usos, descuento_porcentaje, creado_por, activa, minimo_compra
)
SELECT 'Promo Carga 10%', 'descuento', 'Promocion para pruebas de carga',
       'Compra minima de 20 Bs', CURRENT_DATE - 1, CURRENT_DATE + 30,
       1000, 10, u.id_usuario, true, 20
FROM public.usuario u
WHERE u.usuario = 'admin_test'
  AND NOT EXISTS (
    SELECT 1 FROM public.promocion_avanzada WHERE nombre = 'Promo Carga 10%'
  );

INSERT INTO public.promocion_detalle (id_promocion, id_producto, precio_especial, cantidad_requerida)
SELECT pa.id_promocion, p.id_producto, NULL, 1
FROM public.promocion_avanzada pa
JOIN public.producto p ON p.codigo = 'CARGA-001'
WHERE pa.nombre = 'Promo Carga 10%'
  AND NOT EXISTS (
    SELECT 1 FROM public.promocion_detalle pd WHERE pd.id_promocion = pa.id_promocion
  );

INSERT INTO public.cupon (id_promocion, codigo, fecha_vencimiento, limite_usos)
SELECT pa.id_promocion, 'TEST10', CURRENT_DATE + 30, 100
FROM public.promocion_avanzada pa
WHERE pa.nombre = 'Promo Carga 10%'
  AND NOT EXISTS (
    SELECT 1 FROM public.cupon WHERE codigo = 'TEST10'
  );

-- Recompensas de prueba.
INSERT INTO public.recompensa (nombre, descripcion, puntos_requeridos, tipo, valor, activa, stock_ilimitado)
SELECT 'Descuento Test', 'Recompensa de prueba', 50, 'descuento', 10, true, true
WHERE NOT EXISTS (
  SELECT 1 FROM public.recompensa WHERE nombre = 'Descuento Test'
);

-- Tipos y programaciones de turno.
INSERT INTO public.turno_tipo (nombre, hora_inicio, hora_fin, descripcion, color)
SELECT 'Turno Manana Test', '08:00', '16:00', 'Turno de prueba de manana', '#16a34a'
WHERE NOT EXISTS (
  SELECT 1 FROM public.turno_tipo WHERE nombre = 'Turno Manana Test'
);

INSERT INTO public.turno_tipo (nombre, hora_inicio, hora_fin, descripcion, color)
SELECT 'Turno Tarde Test', '16:00', '00:00', 'Turno de prueba de tarde', '#2563eb'
WHERE NOT EXISTS (
  SELECT 1 FROM public.turno_tipo WHERE nombre = 'Turno Tarde Test'
);

INSERT INTO public.turno_programacion (id_empleado, id_turno_tipo, fecha, notas, creado_por, estado)
SELECT e.id_empleado, t.id_turno_tipo, CURRENT_DATE + 1, 'Turno generado para pruebas', u.id_usuario, 'programado'
FROM public.empleado e
JOIN public.usuario u ON u.id_usuario = e.id_usuario
JOIN public.turno_tipo t ON t.nombre = 'Turno Manana Test'
WHERE u.usuario = 'empleado_test'
  AND NOT EXISTS (
    SELECT 1 FROM public.turno_programacion tp
    WHERE tp.id_empleado = e.id_empleado AND tp.fecha = CURRENT_DATE + 1
  );

-- Politica y configuracion de nomina de prueba.
INSERT INTO public.politica_devolucion (nombre, dias_maximos, condicion_producto, requiere_factura, porcentaje_reembolso, activa)
SELECT 'Politica Test', 7, 'Producto sin uso', true, 100, true
WHERE NOT EXISTS (
  SELECT 1 FROM public.politica_devolucion WHERE nombre = 'Politica Test'
);

INSERT INTO public.nomina_configuracion (nombre, salario_base, bono_puntualidad, bono_asistencia, descuento_tardanza, descuento_ausencia)
SELECT 'Configuracion Test', 2500, 100, 100, 25, 100
WHERE NOT EXISTS (
  SELECT 1 FROM public.nomina_configuracion WHERE nombre = 'Configuracion Test'
);

-- Asistencias de prueba.
INSERT INTO public.asistencia (id_empleado, fecha, hora_entrada, hora_salida)
SELECT e.id_empleado, CURRENT_DATE - 1,
       (CURRENT_DATE - 1)::timestamp + time '08:00',
       (CURRENT_DATE - 1)::timestamp + time '16:00'
FROM public.empleado e
JOIN public.usuario u ON u.id_usuario = e.id_usuario
WHERE u.usuario IN ('empleado_test', 'cajero_test', 'repartidor_test')
  AND NOT EXISTS (
    SELECT 1 FROM public.asistencia a
    WHERE a.id_empleado = e.id_empleado AND a.fecha = CURRENT_DATE - 1
  );

-- Ventas, detalles, repartos y puntos de prueba.
DO $$
DECLARE
  v_cajero integer;
  v_repartidor integer;
  v_cliente integer;
  v_producto_1 integer;
  v_producto_2 integer;
  v_venta integer;
  v_total numeric;
  i integer;
BEGIN
  SELECT e.id_empleado INTO v_cajero
  FROM public.empleado e
  JOIN public.usuario u ON u.id_usuario = e.id_usuario
  WHERE u.usuario = 'cajero_test';

  SELECT e.id_empleado INTO v_repartidor
  FROM public.empleado e
  JOIN public.usuario u ON u.id_usuario = e.id_usuario
  WHERE u.usuario = 'repartidor_test';

  SELECT c.id_cliente INTO v_cliente
  FROM public.cliente c
  JOIN public.usuario u ON u.id_usuario = c.id_usuario
  WHERE u.usuario = 'cliente_test';

  IF v_cajero IS NULL OR v_repartidor IS NULL OR v_cliente IS NULL THEN
    RAISE EXCEPTION 'No se encontraron los usuarios base para crear ventas de prueba';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.venta WHERE direccion_envio = 'TEST-CARGA-001'
  ) THEN
    FOR i IN 1..50 LOOP
      SELECT p.id_producto INTO v_producto_1
      FROM public.producto p
      WHERE p.codigo = 'CARGA-' || lpad((((i - 1) % 100) + 1)::text, 3, '0');

      SELECT p.id_producto INTO v_producto_2
      FROM public.producto p
      WHERE p.codigo = 'CARGA-' || lpad(((i % 100) + 1)::text, 3, '0');

      v_total := round((20 + random() * 180)::numeric, 2);

      INSERT INTO public.venta (
        id_empleado, total, id_cliente, fecha, id_repartidor, estado,
        latitud, longitud, metodo_pago, direccion_envio, tipo_entrega
      )
      VALUES (
        v_cajero,
        v_total,
        v_cliente,
        now() - make_interval(days => (i % 30)),
        CASE WHEN i % 3 = 0 THEN v_repartidor ELSE NULL END,
        CASE WHEN i % 3 = 0 THEN 'pendiente' ELSE 'completado' END,
        CASE WHEN i % 3 = 0 THEN -17.7833 ELSE NULL END,
        CASE WHEN i % 3 = 0 THEN -63.1821 ELSE NULL END,
        CASE WHEN i % 2 = 0 THEN 'qr' ELSE 'efectivo' END,
        CASE WHEN i % 3 = 0 THEN 'TEST-CARGA-' || lpad(i::text, 3, '0') ELSE NULL END,
        CASE WHEN i % 3 = 0 THEN 'domicilio' ELSE 'tienda' END
      )
      RETURNING id_venta INTO v_venta;

      INSERT INTO public.detalle_venta (id_venta, id_producto, cantidad, precio_unitario)
      SELECT v_venta, v_producto_1, 1 + (i % 3), p.precio
      FROM public.producto p
      WHERE p.id_producto = v_producto_1;

      INSERT INTO public.detalle_venta (id_venta, id_producto, cantidad, precio_unitario)
      SELECT v_venta, v_producto_2, 1 + (i % 2), p.precio
      FROM public.producto p
      WHERE p.id_producto = v_producto_2;

      IF i % 3 = 0 THEN
        INSERT INTO public.reparto (id_empleado, id_venta, estado)
        VALUES (v_repartidor, v_venta, 'pendiente');

        INSERT INTO public.notificaciones (id_repartidor, id_venta, tipo, titulo, mensaje)
        VALUES (v_repartidor, v_venta, 'nuevo_reparto', 'Nuevo reparto de prueba',
                'Se te ha asignado el pedido de prueba #' || v_venta);
      END IF;
    END LOOP;
  END IF;
END $$;

-- Movimiento inicial de puntos para el cliente de pruebas.
INSERT INTO public.puntos_cliente (id_cliente, puntos_ganados, saldo_actual, concepto, saldo_anterior)
SELECT c.id_cliente, 120, 120, 'Saldo inicial de pruebas', 0
FROM public.cliente c
JOIN public.usuario u ON u.id_usuario = c.id_usuario
WHERE u.usuario = 'cliente_test'
  AND NOT EXISTS (
    SELECT 1 FROM public.puntos_cliente pc WHERE pc.id_cliente = c.id_cliente
  );

-- Reporte de ejemplo.
INSERT INTO public.reporte (tipo_reporte, datos)
SELECT 'productos', jsonb_build_object(
  'origen', 'seed_test',
  'descripcion', 'Reporte inicial de pruebas'
)
WHERE NOT EXISTS (
  SELECT 1 FROM public.reporte WHERE datos ->> 'origen' = 'seed_test'
);

COMMIT;
