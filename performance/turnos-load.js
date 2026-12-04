import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = (__ENV.SUPABASE_URL || '').replace(/\/$/, '');
const anonKey = __ENV.SUPABASE_ANON_KEY || '';
const testUsername = __ENV.TEST_USERNAME || 'empleado_test';
const targetVus = Number(__ENV.K6_TARGET_VUS || 1000);

export const options = {
  stages: [
    { duration: '1m', target: Math.max(1, Math.round(targetVus * 0.1)) },
    { duration: '2m', target: Math.max(1, Math.round(targetVus * 0.5)) },
    { duration: '3m', target: targetVus },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{endpoint:turnos}': ['p(95)<1000', 'p(99)<2000'],
    checks: ['rate>0.99'],
  },
};

function headers() {
  return {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
  };
}

export function setup() {
  if (!baseUrl || !anonKey) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_ANON_KEY');
  }

  const usuarioResponse = http.get(
    `${baseUrl}/rest/v1/usuario?usuario=eq.${encodeURIComponent(testUsername)}&select=id_usuario&limit=1`,
    { headers: headers(), tags: { endpoint: 'turnos-resolver-usuario' } },
  );

  check(usuarioResponse, {
    'usuario de pruebas responde 200': (r) => r.status === 200,
  });

  const usuarios = usuarioResponse.json();
  if (!Array.isArray(usuarios) || usuarios.length !== 1) {
    throw new Error(`No se encontró un usuario único para ${testUsername}`);
  }

  const empleadoResponse = http.get(
    `${baseUrl}/rest/v1/empleado?id_usuario=eq.${usuarios[0].id_usuario}&select=id_empleado&limit=1`,
    { headers: headers(), tags: { endpoint: 'turnos-resolver-empleado' } },
  );

  check(empleadoResponse, {
    'empleado de pruebas responde 200': (r) => r.status === 200,
  });

  const empleados = empleadoResponse.json();
  if (!Array.isArray(empleados) || empleados.length !== 1) {
    throw new Error(`No se encontró un empleado único para ${testUsername}`);
  }

  return { idEmpleado: empleados[0].id_empleado };
}

export default function (data) {
  const select = encodeURIComponent(
    'id_turno,id_empleado,id_turno_tipo,fecha,estado,notas,tipo_turno:turno_tipo(nombre,hora_inicio,hora_fin,color,descripcion)',
  );
  const response = http.get(
    `${baseUrl}/rest/v1/turno_programacion?select=${select}&id_empleado=eq.${data.idEmpleado}&fecha=gte.2026-01-01&fecha=lte.2026-12-31&order=fecha.asc`,
    { headers: headers(), tags: { endpoint: 'turnos' } },
  );

  let body = [];
  try {
    body = response.json();
  } catch {
    // El check de JSON informará del error de respuesta.
  }

  check(response, {
    'turnos responde 200': (r) => r.status === 200,
    'turnos devuelve JSON': (r) => r.headers['Content-Type']?.includes('application/json'),
    'turnos devuelve una lista': () => Array.isArray(body),
  });

  sleep(1);
}
