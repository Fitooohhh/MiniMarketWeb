-- MiniMarket - esquema de pruebas
-- Este archivo crea la estructura publica para el proyecto minimarket_test.
-- No incluye datos reales, credenciales, Storage ni politicas de produccion.
-- Ejecutar solamente en una base de datos de pruebas vacia.

BEGIN;

SET search_path TO public;

-- ============================================================
-- Secuencias utilizadas por las columnas id_*
-- ============================================================

CREATE SEQUENCE IF NOT EXISTS public.empleado_id_empleado_seq;
CREATE SEQUENCE IF NOT EXISTS public.horario_empleado_id_horario_seq;
CREATE SEQUENCE IF NOT EXISTS public.cliente_id_cliente_seq;
CREATE SEQUENCE IF NOT EXISTS public.proveedor_id_proveedor_seq;
CREATE SEQUENCE IF NOT EXISTS public.producto_id_producto_seq;
CREATE SEQUENCE IF NOT EXISTS public.inventario_id_inventario_seq;
CREATE SEQUENCE IF NOT EXISTS public.venta_id_venta_seq;
CREATE SEQUENCE IF NOT EXISTS public.detalle_venta_id_detalle_venta_seq;
CREATE SEQUENCE IF NOT EXISTS public.devolucion_id_devolucion_seq;
CREATE SEQUENCE IF NOT EXISTS public.promocion_id_promocion_seq;
CREATE SEQUENCE IF NOT EXISTS public.orden_compra_id_orden_seq;
CREATE SEQUENCE IF NOT EXISTS public.detalle_orden_id_detalle_orden_seq;
CREATE SEQUENCE IF NOT EXISTS public.reparto_id_reparto_seq;
CREATE SEQUENCE IF NOT EXISTS public.usuario_id_usuario_seq;
CREATE SEQUENCE IF NOT EXISTS public.asistencia_id_asistencia_seq;
CREATE SEQUENCE IF NOT EXISTS public.notificaciones_id_notificacion_seq;
CREATE SEQUENCE IF NOT EXISTS public.promocion_avanzada_id_promocion_seq;
CREATE SEQUENCE IF NOT EXISTS public.promocion_detalle_id_detalle_seq;
CREATE SEQUENCE IF NOT EXISTS public.cupon_id_cupon_seq;
CREATE SEQUENCE IF NOT EXISTS public.programa_lealtad_id_programa_seq;
CREATE SEQUENCE IF NOT EXISTS public.nivel_cliente_id_nivel_seq;
CREATE SEQUENCE IF NOT EXISTS public.puntos_cliente_id_puntos_seq;
CREATE SEQUENCE IF NOT EXISTS public.recompensa_id_recompensa_seq;
CREATE SEQUENCE IF NOT EXISTS public.canje_id_canje_seq;
CREATE SEQUENCE IF NOT EXISTS public.politica_devolucion_id_politica_seq;
CREATE SEQUENCE IF NOT EXISTS public.devolucion_detalle_id_devolucion_detalle_seq;
CREATE SEQUENCE IF NOT EXISTS public.turno_tipo_id_turno_tipo_seq;
CREATE SEQUENCE IF NOT EXISTS public.turno_programacion_id_turno_seq;
CREATE SEQUENCE IF NOT EXISTS public.intercambio_turno_id_intercambio_seq;
CREATE SEQUENCE IF NOT EXISTS public.nomina_configuracion_id_config_seq;
CREATE SEQUENCE IF NOT EXISTS public.nomina_periodo_id_periodo_seq;
CREATE SEQUENCE IF NOT EXISTS public.nomina_detalle_id_detalle_seq;
CREATE SEQUENCE IF NOT EXISTS public.deduccion_id_deduccion_seq;
CREATE SEQUENCE IF NOT EXISTS public.bono_id_bono_seq;
CREATE SEQUENCE IF NOT EXISTS public.reporte_id_reporte_seq;

-- ============================================================
-- Tablas sin dependencias externas
-- ============================================================

CREATE TABLE IF NOT EXISTS public.usuario (
  usuario text NOT NULL UNIQUE,
  contrasena text NOT NULL,
  rol text NOT NULL,
  id_usuario integer NOT NULL DEFAULT nextval('public.usuario_id_usuario_seq'::regclass),
  nombre text,
  telefono text,
  CONSTRAINT usuario_pkey PRIMARY KEY (id_usuario)
);

CREATE TABLE IF NOT EXISTS public.proveedor (
  nombre text NOT NULL,
  contacto text,
  telefono text,
  direccion text,
  id_proveedor integer NOT NULL DEFAULT nextval('public.proveedor_id_proveedor_seq'::regclass),
  CONSTRAINT proveedor_pkey PRIMARY KEY (id_proveedor)
);

CREATE TABLE IF NOT EXISTS public.producto (
  codigo text NOT NULL,
  nombre text NOT NULL,
  categoria text,
  precio numeric NOT NULL,
  fecha_vencimiento date,
  id_producto integer NOT NULL DEFAULT nextval('public.producto_id_producto_seq'::regclass),
  stock integer DEFAULT 0,
  imagen_url text,
  imagen_codigo_url text,
  CONSTRAINT producto_pkey PRIMARY KEY (id_producto)
);

CREATE TABLE IF NOT EXISTS public.programa_lealtad (
  nombre text NOT NULL,
  id_programa integer NOT NULL DEFAULT nextval('public.programa_lealtad_id_programa_seq'::regclass),
  puntos_por_dolar numeric DEFAULT 1,
  puntos_minimos_canje integer DEFAULT 100,
  activo boolean DEFAULT true,
  fecha_creacion timestamp without time zone DEFAULT now(),
  CONSTRAINT programa_lealtad_pkey PRIMARY KEY (id_programa)
);

CREATE TABLE IF NOT EXISTS public.nivel_cliente (
  nombre text NOT NULL,
  puntos_minimos integer NOT NULL,
  beneficios text,
  id_nivel integer NOT NULL DEFAULT nextval('public.nivel_cliente_id_nivel_seq'::regclass),
  multiplicador_puntos numeric DEFAULT 1,
  descuento_especial numeric DEFAULT 0,
  CONSTRAINT nivel_cliente_pkey PRIMARY KEY (id_nivel)
);

CREATE TABLE IF NOT EXISTS public.politica_devolucion (
  nombre text NOT NULL,
  dias_maximos integer NOT NULL,
  condicion_producto text,
  id_politica integer NOT NULL DEFAULT nextval('public.politica_devolucion_id_politica_seq'::regclass),
  requiere_factura boolean DEFAULT true,
  porcentaje_reembolso numeric DEFAULT 100,
  credito_tienda boolean DEFAULT false,
  activa boolean DEFAULT true,
  CONSTRAINT politica_devolucion_pkey PRIMARY KEY (id_politica)
);

CREATE TABLE IF NOT EXISTS public.turno_tipo (
  nombre text NOT NULL,
  hora_inicio time without time zone NOT NULL,
  hora_fin time without time zone NOT NULL,
  descripcion text,
  id_turno_tipo integer NOT NULL DEFAULT nextval('public.turno_tipo_id_turno_tipo_seq'::regclass),
  color text DEFAULT '#6366f1'::text,
  CONSTRAINT turno_tipo_pkey PRIMARY KEY (id_turno_tipo)
);

CREATE TABLE IF NOT EXISTS public.nomina_configuracion (
  nombre text NOT NULL,
  salario_base numeric NOT NULL,
  id_config integer NOT NULL DEFAULT nextval('public.nomina_configuracion_id_config_seq'::regclass),
  hora_entrada time without time zone DEFAULT '08:00:00'::time without time zone,
  hora_salida time without time zone DEFAULT '17:00:00'::time without time zone,
  dias_laborales integer DEFAULT 5,
  bono_puntualidad numeric DEFAULT 0,
  bono_asistencia numeric DEFAULT 0,
  descuento_tardanza numeric DEFAULT 0,
  descuento_ausencia numeric DEFAULT 0,
  activo boolean DEFAULT true,
  CONSTRAINT nomina_configuracion_pkey PRIMARY KEY (id_config)
);

CREATE TABLE IF NOT EXISTS public.nomina_periodo (
  nombre text NOT NULL,
  fecha_inicio date NOT NULL,
  fecha_fin date NOT NULL,
  fecha_proceso timestamp without time zone,
  id_periodo integer NOT NULL DEFAULT nextval('public.nomina_periodo_id_periodo_seq'::regclass),
  estado text DEFAULT 'abierto'::text CHECK (estado = ANY (ARRAY['abierto'::text, 'procesando'::text, 'cerrado'::text])),
  total_nomina numeric DEFAULT 0,
  CONSTRAINT nomina_periodo_pkey PRIMARY KEY (id_periodo)
);

CREATE TABLE IF NOT EXISTS public.deduccion (
  nombre text NOT NULL,
  tipo text CHECK (tipo = ANY (ARRAY['fijo'::text, 'porcentaje'::text])),
  valor numeric NOT NULL,
  descripcion text,
  id_deduccion integer NOT NULL DEFAULT nextval('public.deduccion_id_deduccion_seq'::regclass),
  activo boolean DEFAULT true,
  CONSTRAINT deduccion_pkey PRIMARY KEY (id_deduccion)
);

CREATE TABLE IF NOT EXISTS public.bono (
  nombre text NOT NULL,
  tipo text CHECK (tipo = ANY (ARRAY['fijo'::text, 'porcentaje'::text, 'hora'::text])),
  valor numeric NOT NULL,
  condiciones text,
  id_bono integer NOT NULL DEFAULT nextval('public.bono_id_bono_seq'::regclass),
  activo boolean DEFAULT true,
  CONSTRAINT bono_pkey PRIMARY KEY (id_bono)
);

CREATE TABLE IF NOT EXISTS public.reporte (
  tipo_reporte text NOT NULL CHECK (tipo_reporte = ANY (ARRAY['ventas_repartos'::text, 'productos'::text])),
  datos jsonb NOT NULL,
  id_reporte integer NOT NULL DEFAULT nextval('public.reporte_id_reporte_seq'::regclass),
  fecha_creacion timestamp with time zone DEFAULT now(),
  CONSTRAINT reporte_pkey PRIMARY KEY (id_reporte)
);

-- ============================================================
-- Tablas con relaciones
-- ============================================================

CREATE TABLE IF NOT EXISTS public.empleado (
  nombre text NOT NULL,
  direccion text,
  telefono text,
  fecha_ingreso date,
  rol text,
  id_empleado integer NOT NULL DEFAULT nextval('public.empleado_id_empleado_seq'::regclass),
  id_usuario integer UNIQUE,
  tipo_cargo text DEFAULT 'vendedor'::text,
  CONSTRAINT empleado_pkey PRIMARY KEY (id_empleado),
  CONSTRAINT empleado_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario)
);

CREATE TABLE IF NOT EXISTS public.cliente (
  nombre text NOT NULL,
  tipo text NOT NULL,
  ci_ruc text NOT NULL,
  direccion text,
  telefono text,
  id_cliente integer NOT NULL DEFAULT nextval('public.cliente_id_cliente_seq'::regclass),
  credito numeric DEFAULT 0,
  id_usuario integer UNIQUE,
  id_nivel_actual integer,
  puntos_acumulados integer DEFAULT 0,
  fecha_ultimo_canje date,
  CONSTRAINT cliente_pkey PRIMARY KEY (id_cliente),
  CONSTRAINT cliente_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario),
  CONSTRAINT cliente_id_nivel_actual_fkey FOREIGN KEY (id_nivel_actual) REFERENCES public.nivel_cliente(id_nivel)
);

CREATE TABLE IF NOT EXISTS public.inventario (
  id_producto integer NOT NULL,
  cantidad integer NOT NULL,
  fecha_ingreso date NOT NULL,
  id_inventario integer NOT NULL DEFAULT nextval('public.inventario_id_inventario_seq'::regclass),
  CONSTRAINT inventario_pkey PRIMARY KEY (id_inventario),
  CONSTRAINT fk_inventario_producto FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto)
);

CREATE TABLE IF NOT EXISTS public.orden_compra (
  id_proveedor integer NOT NULL,
  estado text,
  id_orden integer NOT NULL DEFAULT nextval('public.orden_compra_id_orden_seq'::regclass),
  fecha timestamp with time zone DEFAULT now(),
  CONSTRAINT orden_compra_pkey PRIMARY KEY (id_orden),
  CONSTRAINT fk_ordencompra_proveedor FOREIGN KEY (id_proveedor) REFERENCES public.proveedor(id_proveedor)
);

CREATE TABLE IF NOT EXISTS public.promocion (
  id_producto integer NOT NULL,
  fecha_inicio date,
  fecha_fin date,
  id_promocion integer NOT NULL DEFAULT nextval('public.promocion_id_promocion_seq'::regclass),
  descuento numeric DEFAULT 0,
  tipo_promocion text NOT NULL CHECK (tipo_promocion = ANY (ARRAY['simple'::text, 'avanzada'::text])),
  CONSTRAINT promocion_pkey PRIMARY KEY (id_promocion),
  CONSTRAINT fk_promocion_producto FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto)
);

CREATE TABLE IF NOT EXISTS public.promocion_avanzada (
  nombre text NOT NULL,
  tipo text NOT NULL CHECK (tipo = ANY (ARRAY['descuento'::text, '2x1'::text, 'combo'::text, 'cupon'::text])),
  descripcion text,
  condiciones text,
  fecha_inicio date NOT NULL,
  fecha_fin date NOT NULL,
  limite_usos integer,
  descuento_porcentaje numeric CHECK (descuento_porcentaje >= 0::numeric AND descuento_porcentaje <= 100::numeric),
  monto_descuento numeric CHECK (monto_descuento >= 0::numeric),
  creado_por integer,
  id_promocion integer NOT NULL DEFAULT nextval('public.promocion_avanzada_id_promocion_seq'::regclass),
  activa boolean DEFAULT true,
  usos_actuales integer DEFAULT 0,
  minimo_compra numeric DEFAULT 0,
  fecha_creacion timestamp without time zone DEFAULT now(),
  CONSTRAINT promocion_avanzada_pkey PRIMARY KEY (id_promocion),
  CONSTRAINT promocion_avanzada_creado_por_fkey FOREIGN KEY (creado_por) REFERENCES public.usuario(id_usuario)
);

CREATE TABLE IF NOT EXISTS public.venta (
  id_empleado integer NOT NULL,
  total numeric,
  id_venta integer NOT NULL DEFAULT nextval('public.venta_id_venta_seq'::regclass),
  id_cliente integer,
  fecha timestamp with time zone DEFAULT now(),
  id_repartidor integer,
  estado text DEFAULT 'pendiente'::text,
  latitud numeric,
  longitud numeric,
  metodo_pago text,
  direccion_envio text,
  tipo_entrega text,
  CONSTRAINT venta_pkey PRIMARY KEY (id_venta),
  CONSTRAINT fk_venta_cliente FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente),
  CONSTRAINT fk_venta_empleado FOREIGN KEY (id_empleado) REFERENCES public.empleado(id_empleado),
  CONSTRAINT fk_venta_repartidor FOREIGN KEY (id_repartidor) REFERENCES public.empleado(id_empleado)
);

CREATE TABLE IF NOT EXISTS public.detalle_orden (
  id_orden integer NOT NULL,
  id_producto integer NOT NULL,
  cantidad integer NOT NULL,
  id_detalle_orden integer NOT NULL DEFAULT nextval('public.detalle_orden_id_detalle_orden_seq'::regclass),
  CONSTRAINT detalle_orden_pkey PRIMARY KEY (id_detalle_orden),
  CONSTRAINT fk_detalleorden_orden FOREIGN KEY (id_orden) REFERENCES public.orden_compra(id_orden),
  CONSTRAINT fk_detalleorden_producto FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto)
);

CREATE TABLE IF NOT EXISTS public.detalle_venta (
  id_venta integer NOT NULL,
  id_producto integer NOT NULL,
  cantidad integer NOT NULL,
  precio_unitario numeric NOT NULL,
  id_detalle_venta integer NOT NULL DEFAULT nextval('public.detalle_venta_id_detalle_venta_seq'::regclass),
  CONSTRAINT detalle_venta_pkey PRIMARY KEY (id_detalle_venta),
  CONSTRAINT fk_detalleventa_venta FOREIGN KEY (id_venta) REFERENCES public.venta(id_venta),
  CONSTRAINT fk_detalleventa_producto FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto)
);

CREATE TABLE IF NOT EXISTS public.devolucion (
  id_detalle_venta integer NOT NULL,
  cantidad integer NOT NULL,
  id_devolucion integer NOT NULL DEFAULT nextval('public.devolucion_id_devolucion_seq'::regclass),
  fecha timestamp with time zone DEFAULT now(),
  CONSTRAINT devolucion_pkey PRIMARY KEY (id_devolucion),
  CONSTRAINT fk_devolucion_detalleventa FOREIGN KEY (id_detalle_venta) REFERENCES public.detalle_venta(id_detalle_venta)
);

CREATE TABLE IF NOT EXISTS public.reparto (
  id_empleado integer NOT NULL,
  id_venta integer NOT NULL,
  estado text,
  id_reparto integer NOT NULL DEFAULT nextval('public.reparto_id_reparto_seq'::regclass),
  fecha timestamp with time zone DEFAULT now(),
  CONSTRAINT reparto_pkey PRIMARY KEY (id_reparto),
  CONSTRAINT fk_reparto_venta FOREIGN KEY (id_venta) REFERENCES public.venta(id_venta),
  CONSTRAINT fk_reparto_empleado FOREIGN KEY (id_empleado) REFERENCES public.empleado(id_empleado)
);

CREATE TABLE IF NOT EXISTS public.asistencia (
  id_empleado integer NOT NULL,
  fecha date NOT NULL,
  hora_entrada timestamp with time zone,
  hora_salida timestamp with time zone,
  id_asistencia integer NOT NULL DEFAULT nextval('public.asistencia_id_asistencia_seq'::regclass),
  CONSTRAINT asistencia_pkey PRIMARY KEY (id_asistencia),
  CONSTRAINT fk_asistencia_empleado FOREIGN KEY (id_empleado) REFERENCES public.empleado(id_empleado)
);

CREATE TABLE IF NOT EXISTS public.horario_empleado (
  id_empleado integer NOT NULL,
  turno text,
  dia date NOT NULL,
  id_horario integer NOT NULL DEFAULT nextval('public.horario_empleado_id_horario_seq'::regclass),
  es_festivo boolean DEFAULT false,
  CONSTRAINT horario_empleado_pkey PRIMARY KEY (id_horario),
  CONSTRAINT fk_horario_empleado_empleado FOREIGN KEY (id_empleado) REFERENCES public.empleado(id_empleado)
);

CREATE TABLE IF NOT EXISTS public.notificaciones (
  id_repartidor integer NOT NULL,
  id_venta integer NOT NULL,
  tipo text NOT NULL,
  titulo text NOT NULL,
  mensaje text NOT NULL,
  id_notificacion integer NOT NULL DEFAULT nextval('public.notificaciones_id_notificacion_seq'::regclass),
  leida boolean DEFAULT false,
  fecha timestamp with time zone DEFAULT now(),
  CONSTRAINT notificaciones_pkey PRIMARY KEY (id_notificacion),
  CONSTRAINT fk_notificaciones_venta FOREIGN KEY (id_venta) REFERENCES public.venta(id_venta),
  CONSTRAINT fk_notificaciones_repartidor FOREIGN KEY (id_repartidor) REFERENCES public.empleado(id_empleado)
);

CREATE TABLE IF NOT EXISTS public.promocion_detalle (
  id_promocion integer,
  id_producto integer,
  precio_especial numeric,
  id_detalle integer NOT NULL DEFAULT nextval('public.promocion_detalle_id_detalle_seq'::regclass),
  cantidad_requerida integer DEFAULT 1,
  cantidad_regalo integer DEFAULT 0,
  obligatorio boolean DEFAULT true,
  CONSTRAINT promocion_detalle_pkey PRIMARY KEY (id_detalle),
  CONSTRAINT promocion_detalle_id_promocion_fkey FOREIGN KEY (id_promocion) REFERENCES public.promocion_avanzada(id_promocion),
  CONSTRAINT promocion_detalle_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto)
);

CREATE TABLE IF NOT EXISTS public.cupon (
  id_promocion integer,
  codigo text NOT NULL UNIQUE,
  id_cliente integer,
  fecha_uso timestamp without time zone,
  fecha_vencimiento date,
  id_cupon integer NOT NULL DEFAULT nextval('public.cupon_id_cupon_seq'::regclass),
  usado boolean DEFAULT false,
  limite_usos integer DEFAULT 1,
  usos_actuales integer DEFAULT 0,
  CONSTRAINT cupon_pkey PRIMARY KEY (id_cupon),
  CONSTRAINT cupon_id_promocion_fkey FOREIGN KEY (id_promocion) REFERENCES public.promocion_avanzada(id_promocion),
  CONSTRAINT cupon_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente)
);

CREATE TABLE IF NOT EXISTS public.puntos_cliente (
  id_cliente integer,
  id_venta integer,
  puntos_ganados integer NOT NULL,
  saldo_actual integer NOT NULL,
  concepto text,
  id_puntos integer NOT NULL DEFAULT nextval('public.puntos_cliente_id_puntos_seq'::regclass),
  puntos_usados integer DEFAULT 0,
  saldo_anterior integer DEFAULT 0,
  fecha timestamp without time zone DEFAULT now(),
  CONSTRAINT puntos_cliente_pkey PRIMARY KEY (id_puntos),
  CONSTRAINT puntos_cliente_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente),
  CONSTRAINT puntos_cliente_id_venta_fkey FOREIGN KEY (id_venta) REFERENCES public.venta(id_venta)
);

CREATE TABLE IF NOT EXISTS public.recompensa (
  nombre text NOT NULL,
  descripcion text,
  puntos_requeridos integer NOT NULL,
  tipo text NOT NULL CHECK (tipo = ANY (ARRAY['descuento'::text, 'producto'::text, 'servicio'::text])),
  valor numeric,
  id_producto_relacionado integer,
  id_recompensa integer NOT NULL DEFAULT nextval('public.recompensa_id_recompensa_seq'::regclass),
  activa boolean DEFAULT true,
  stock_ilimitado boolean DEFAULT true,
  stock_disponible integer DEFAULT 0,
  CONSTRAINT recompensa_pkey PRIMARY KEY (id_recompensa),
  CONSTRAINT recompensa_id_producto_relacionado_fkey FOREIGN KEY (id_producto_relacionado) REFERENCES public.producto(id_producto)
);

CREATE TABLE IF NOT EXISTS public.canje (
  id_cliente integer,
  id_recompensa integer,
  puntos_utilizados integer NOT NULL,
  fecha_vencimiento date,
  id_canje integer NOT NULL DEFAULT nextval('public.canje_id_canje_seq'::regclass),
  fecha_canje timestamp without time zone DEFAULT now(),
  estado text DEFAULT 'activo'::text CHECK (estado = ANY (ARRAY['activo'::text, 'usado'::text, 'expirado'::text])),
  CONSTRAINT canje_pkey PRIMARY KEY (id_canje),
  CONSTRAINT canje_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente),
  CONSTRAINT canje_id_recompensa_fkey FOREIGN KEY (id_recompensa) REFERENCES public.recompensa(id_recompensa)
);

CREATE TABLE IF NOT EXISTS public.devolucion_detalle (
  id_devolucion integer,
  id_detalle_venta integer,
  cantidad_devuelta integer NOT NULL,
  motivo text NOT NULL,
  id_empleado_autoriza integer,
  fecha_autorizacion timestamp without time zone,
  tipo_reembolso text CHECK (tipo_reembolso = ANY (ARRAY['efectivo'::text, 'credito_tienda'::text, 'transferencia'::text])),
  monto_reembolso numeric,
  id_devolucion_detalle integer NOT NULL DEFAULT nextval('public.devolucion_detalle_id_devolucion_detalle_seq'::regclass),
  estado text DEFAULT 'pendiente'::text CHECK (estado = ANY (ARRAY['pendiente'::text, 'aprobada'::text, 'rechazada'::text, 'procesada'::text])),
  CONSTRAINT devolucion_detalle_pkey PRIMARY KEY (id_devolucion_detalle),
  CONSTRAINT devolucion_detalle_id_devolucion_fkey FOREIGN KEY (id_devolucion) REFERENCES public.devolucion(id_devolucion),
  CONSTRAINT devolucion_detalle_id_detalle_venta_fkey FOREIGN KEY (id_detalle_venta) REFERENCES public.detalle_venta(id_detalle_venta),
  CONSTRAINT devolucion_detalle_id_empleado_autoriza_fkey FOREIGN KEY (id_empleado_autoriza) REFERENCES public.empleado(id_empleado)
);

CREATE TABLE IF NOT EXISTS public.turno_programacion (
  id_empleado integer,
  id_turno_tipo integer,
  fecha date NOT NULL,
  notas text,
  creado_por integer,
  id_turno integer NOT NULL DEFAULT nextval('public.turno_programacion_id_turno_seq'::regclass),
  estado text DEFAULT 'programado'::text CHECK (estado = ANY (ARRAY['programado'::text, 'confirmado'::text, 'cumplido'::text, 'ausente'::text, 'cancelado'::text])),
  fecha_creacion timestamp without time zone DEFAULT now(),
  CONSTRAINT turno_programacion_pkey PRIMARY KEY (id_turno),
  CONSTRAINT turno_programacion_id_empleado_fkey FOREIGN KEY (id_empleado) REFERENCES public.empleado(id_empleado),
  CONSTRAINT turno_programacion_id_turno_tipo_fkey FOREIGN KEY (id_turno_tipo) REFERENCES public.turno_tipo(id_turno_tipo),
  CONSTRAINT turno_programacion_creado_por_fkey FOREIGN KEY (creado_por) REFERENCES public.usuario(id_usuario)
);

CREATE TABLE IF NOT EXISTS public.intercambio_turno (
  id_turno_original integer,
  id_empleado_solicita integer,
  id_empleado_destino integer,
  fecha_intercambio date NOT NULL,
  motivo text,
  fecha_respuesta timestamp without time zone,
  id_intercambio integer NOT NULL DEFAULT nextval('public.intercambio_turno_id_intercambio_seq'::regclass),
  estado text DEFAULT 'solicitado'::text CHECK (estado = ANY (ARRAY['solicitado'::text, 'aceptado'::text, 'rechazado'::text, 'cancelado'::text])),
  CONSTRAINT intercambio_turno_pkey PRIMARY KEY (id_intercambio),
  CONSTRAINT intercambio_turno_id_turno_original_fkey FOREIGN KEY (id_turno_original) REFERENCES public.turno_programacion(id_turno),
  CONSTRAINT intercambio_turno_id_empleado_solicita_fkey FOREIGN KEY (id_empleado_solicita) REFERENCES public.empleado(id_empleado),
  CONSTRAINT intercambio_turno_id_empleado_destino_fkey FOREIGN KEY (id_empleado_destino) REFERENCES public.empleado(id_empleado)
);

CREATE TABLE IF NOT EXISTS public.nomina_detalle (
  id_periodo integer,
  id_empleado integer,
  salario_base numeric NOT NULL,
  total_neto numeric NOT NULL,
  observaciones text,
  id_detalle integer NOT NULL DEFAULT nextval('public.nomina_detalle_id_detalle_seq'::regclass),
  horas_trabajadas numeric DEFAULT 0,
  bonos numeric DEFAULT 0,
  descuentos numeric DEFAULT 0,
  fecha_calculo timestamp without time zone DEFAULT now(),
  CONSTRAINT nomina_detalle_pkey PRIMARY KEY (id_detalle),
  CONSTRAINT nomina_detalle_id_periodo_fkey FOREIGN KEY (id_periodo) REFERENCES public.nomina_periodo(id_periodo),
  CONSTRAINT nomina_detalle_id_empleado_fkey FOREIGN KEY (id_empleado) REFERENCES public.empleado(id_empleado)
);

-- ============================================================
-- Indices utiles para consultas y pruebas de carga
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_producto_categoria ON public.producto(categoria);
CREATE INDEX IF NOT EXISTS idx_producto_stock ON public.producto(stock);
CREATE INDEX IF NOT EXISTS idx_venta_cliente ON public.venta(id_cliente);
CREATE INDEX IF NOT EXISTS idx_venta_fecha ON public.venta(fecha);
CREATE INDEX IF NOT EXISTS idx_venta_estado ON public.venta(estado);
CREATE INDEX IF NOT EXISTS idx_detalle_venta_venta ON public.detalle_venta(id_venta);
CREATE INDEX IF NOT EXISTS idx_reparto_empleado_estado ON public.reparto(id_empleado, estado);
CREATE INDEX IF NOT EXISTS idx_asistencia_empleado_fecha ON public.asistencia(id_empleado, fecha);
CREATE INDEX IF NOT EXISTS idx_notificaciones_repartidor_leida ON public.notificaciones(id_repartidor, leida);
CREATE INDEX IF NOT EXISTS idx_turno_programacion_empleado_fecha ON public.turno_programacion(id_empleado, fecha);

-- Asociar secuencias con sus columnas para que los respaldos y herramientas de
-- PostgreSQL reconozcan correctamente la propiedad de cada secuencia.
ALTER SEQUENCE public.empleado_id_empleado_seq OWNED BY public.empleado.id_empleado;
ALTER SEQUENCE public.horario_empleado_id_horario_seq OWNED BY public.horario_empleado.id_horario;
ALTER SEQUENCE public.cliente_id_cliente_seq OWNED BY public.cliente.id_cliente;
ALTER SEQUENCE public.proveedor_id_proveedor_seq OWNED BY public.proveedor.id_proveedor;
ALTER SEQUENCE public.producto_id_producto_seq OWNED BY public.producto.id_producto;
ALTER SEQUENCE public.inventario_id_inventario_seq OWNED BY public.inventario.id_inventario;
ALTER SEQUENCE public.venta_id_venta_seq OWNED BY public.venta.id_venta;
ALTER SEQUENCE public.detalle_venta_id_detalle_venta_seq OWNED BY public.detalle_venta.id_detalle_venta;
ALTER SEQUENCE public.devolucion_id_devolucion_seq OWNED BY public.devolucion.id_devolucion;
ALTER SEQUENCE public.promocion_id_promocion_seq OWNED BY public.promocion.id_promocion;
ALTER SEQUENCE public.orden_compra_id_orden_seq OWNED BY public.orden_compra.id_orden;
ALTER SEQUENCE public.detalle_orden_id_detalle_orden_seq OWNED BY public.detalle_orden.id_detalle_orden;
ALTER SEQUENCE public.reparto_id_reparto_seq OWNED BY public.reparto.id_reparto;
ALTER SEQUENCE public.usuario_id_usuario_seq OWNED BY public.usuario.id_usuario;
ALTER SEQUENCE public.asistencia_id_asistencia_seq OWNED BY public.asistencia.id_asistencia;
ALTER SEQUENCE public.notificaciones_id_notificacion_seq OWNED BY public.notificaciones.id_notificacion;
ALTER SEQUENCE public.promocion_avanzada_id_promocion_seq OWNED BY public.promocion_avanzada.id_promocion;
ALTER SEQUENCE public.promocion_detalle_id_detalle_seq OWNED BY public.promocion_detalle.id_detalle;
ALTER SEQUENCE public.cupon_id_cupon_seq OWNED BY public.cupon.id_cupon;
ALTER SEQUENCE public.programa_lealtad_id_programa_seq OWNED BY public.programa_lealtad.id_programa;
ALTER SEQUENCE public.nivel_cliente_id_nivel_seq OWNED BY public.nivel_cliente.id_nivel;
ALTER SEQUENCE public.puntos_cliente_id_puntos_seq OWNED BY public.puntos_cliente.id_puntos;
ALTER SEQUENCE public.recompensa_id_recompensa_seq OWNED BY public.recompensa.id_recompensa;
ALTER SEQUENCE public.canje_id_canje_seq OWNED BY public.canje.id_canje;
ALTER SEQUENCE public.politica_devolucion_id_politica_seq OWNED BY public.politica_devolucion.id_politica;
ALTER SEQUENCE public.devolucion_detalle_id_devolucion_detalle_seq OWNED BY public.devolucion_detalle.id_devolucion_detalle;
ALTER SEQUENCE public.turno_tipo_id_turno_tipo_seq OWNED BY public.turno_tipo.id_turno_tipo;
ALTER SEQUENCE public.turno_programacion_id_turno_seq OWNED BY public.turno_programacion.id_turno;
ALTER SEQUENCE public.intercambio_turno_id_intercambio_seq OWNED BY public.intercambio_turno.id_intercambio;
ALTER SEQUENCE public.nomina_configuracion_id_config_seq OWNED BY public.nomina_configuracion.id_config;
ALTER SEQUENCE public.nomina_periodo_id_periodo_seq OWNED BY public.nomina_periodo.id_periodo;
ALTER SEQUENCE public.nomina_detalle_id_detalle_seq OWNED BY public.nomina_detalle.id_detalle;
ALTER SEQUENCE public.deduccion_id_deduccion_seq OWNED BY public.deduccion.id_deduccion;
ALTER SEQUENCE public.bono_id_bono_seq OWNED BY public.bono.id_bono;
ALTER SEQUENCE public.reporte_id_reporte_seq OWNED BY public.reporte.id_reporte;

COMMIT;
