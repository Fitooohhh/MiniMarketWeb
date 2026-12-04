import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = (__ENV.SUPABASE_URL || '').replace(/\/$/, '');
const anonKey = __ENV.SUPABASE_ANON_KEY || '';
const testUsername = __ENV.TEST_USERNAME || 'cliente_test';
// Las escrituras se mantienen en 10 VUs por defecto para proteger la base de pruebas.
const targetVus = Number(__ENV.K6_TARGET_VUS || 10);

export const options = {
  stages: [
    { duration: '1m', target: Math.max(1, Math.round(targetVus * 0.1)) },
    { duration: '2m', target: Math.max(1, Math.round(targetVus * 0.5)) },
    { duration: '3m', target: targetVus },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{endpoint:crear-venta}': ['p(95)<1500', 'p(99)<3000'],
    'http_req_duration{endpoint:crear-detalle}': ['p(95)<1500', 'p(99)<3000'],
    checks: ['rate>0.99'],
  },
};

function headers(prefer = 'return=representation') {
  return {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
    'Content-Type': 'application/json',
    Prefer: prefer,
  };
}

export function setup() {
  if (!baseUrl || !anonKey) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_ANON_KEY');
  }

  const usuarioResponse = http.get(
    `${baseUrl}/rest/v1/usuario?usuario=eq.${encodeURIComponent(testUsername)}&select=id_usuario&limit=1`,
    { headers: headers(), tags: { endpoint: 'resolver-usuario' } },
  );
  const usuarios = usuarioResponse.json();

  check(usuarioResponse, {
    'usuario de prueba responde 200': (r) => r.status === 200,
    'usuario de prueba existe': () => Array.isArray(usuarios) && usuarios.length === 1,
  });

  if (!Array.isArray(usuarios) || usuarios.length !== 1) {
    throw new Error(`No se encontró un usuario único para ${testUsername}`);
  }

  const clienteResponse = http.get(
    `${baseUrl}/rest/v1/cliente?id_usuario=eq.${usuarios[0].id_usuario}&select=id_cliente&limit=1`,
    { headers: headers(), tags: { endpoint: 'resolver-cliente' } },
  );
  const clientes = clienteResponse.json();

  check(clienteResponse, {
    'cliente de prueba responde 200': (r) => r.status === 200,
    'cliente de prueba existe': () => Array.isArray(clientes) && clientes.length === 1,
  });

  const empleadoResponse = http.get(
    `${baseUrl}/rest/v1/empleado?select=id_empleado&order=id_empleado.asc&limit=1`,
    { headers: headers(), tags: { endpoint: 'resolver-empleado' } },
  );
  const empleados = empleadoResponse.json();

  check(empleadoResponse, {
    'empleado de prueba responde 200': (r) => r.status === 200,
    'empleado de prueba existe': () => Array.isArray(empleados) && empleados.length === 1,
  });

  const productoResponse = http.get(
    `${baseUrl}/rest/v1/producto?stock=gt.0&select=id_producto,precio&order=id_producto.asc&limit=1`,
    { headers: headers(), tags: { endpoint: 'resolver-producto' } },
  );
  const productos = productoResponse.json();

  check(productoResponse, {
    'producto de prueba responde 200': (r) => r.status === 200,
    'producto con stock existe': () => Array.isArray(productos) && productos.length === 1,
  });

  if (!Array.isArray(clientes) || clientes.length !== 1 ||
      !Array.isArray(empleados) || empleados.length !== 1 ||
      !Array.isArray(productos) || productos.length !== 1) {
    throw new Error('No hay datos suficientes para ejecutar la prueba de escritura');
  }

  return {
    idCliente: clientes[0].id_cliente,
    idEmpleado: empleados[0].id_empleado,
    idProducto: productos[0].id_producto,
    precio: Number(productos[0].precio),
  };
}

export default function (data) {
  let idVenta = null;
  let idDetalle = null;

  const ventaResponse = http.post(
    `${baseUrl}/rest/v1/venta`,
    JSON.stringify({
      id_cliente: data.idCliente,
      id_empleado: data.idEmpleado,
      total: data.precio,
      estado: 'pendiente',
      metodo_pago: 'efectivo',
      tipo_entrega: 'tienda',
    }),
    { headers: headers(), tags: { endpoint: 'crear-venta' } },
  );

  let venta = [];
  try {
    venta = ventaResponse.json();
  } catch {
    // El check de JSON detectará la respuesta inválida.
  }

  check(ventaResponse, {
    'venta creada': (r) => r.status === 201 || r.status === 200,
    'venta devuelve identificador': () => Array.isArray(venta) && venta.length === 1 && venta[0].id_venta,
  });

  idVenta = venta?.[0]?.id_venta || null;

  if (idVenta) {
    const detalleResponse = http.post(
      `${baseUrl}/rest/v1/detalle_venta`,
      JSON.stringify({
        id_venta: idVenta,
        id_producto: data.idProducto,
        cantidad: 1,
        precio_unitario: data.precio,
      }),
      { headers: headers(), tags: { endpoint: 'crear-detalle' } },
    );

    let detalle = [];
    try {
      detalle = detalleResponse.json();
    } catch {
      // El check de JSON detectará la respuesta inválida.
    }

    check(detalleResponse, {
      'detalle creado': (r) => r.status === 201 || r.status === 200,
      'detalle devuelve identificador': () => Array.isArray(detalle) && detalle.length === 1 && detalle[0].id_detalle_venta,
    });

    idDetalle = detalle?.[0]?.id_detalle_venta || null;
  }

  if (idDetalle) {
    const detalleDeleteResponse = http.del(
      `${baseUrl}/rest/v1/detalle_venta?id_detalle_venta=eq.${idDetalle}`,
      null,
      { headers: headers('return=minimal'), tags: { endpoint: 'limpiar-detalle' } },
    );

    check(detalleDeleteResponse, {
      'detalle limpiado': (r) => r.status === 204 || r.status === 200,
    });
  }

  if (idVenta) {
    const ventaDeleteResponse = http.del(
      `${baseUrl}/rest/v1/venta?id_venta=eq.${idVenta}`,
      null,
      { headers: headers('return=minimal'), tags: { endpoint: 'limpiar-venta' } },
    );

    check(ventaDeleteResponse, {
      'venta limpiada': (r) => r.status === 204 || r.status === 200,
    });
  }

  sleep(1);
}
