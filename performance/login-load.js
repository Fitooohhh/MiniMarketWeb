import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = (__ENV.SUPABASE_URL || '').replace(/\/$/, '');
const anonKey = __ENV.SUPABASE_ANON_KEY || '';
const username = __ENV.TEST_USERNAME || 'cliente_test';
const password = __ENV.TEST_PASSWORD || '1234';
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
    http_req_duration: ['p(95)<1000', 'p(99)<2000'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  if (!baseUrl || !anonKey) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_ANON_KEY');
  }

  const query = [
    `usuario=eq.${encodeURIComponent(username)}`,
    `contrasena=eq.${encodeURIComponent(password)}`,
    'select=id_usuario,usuario,rol,nombre',
    'limit=1',
  ].join('&');

  const response = http.get(`${baseUrl}/rest/v1/usuario?${query.toString()}`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
    tags: { endpoint: 'login' },
  });

  let body = [];
  try {
    body = response.json();
  } catch {
    // El check de JSON informará del error de respuesta.
  }

  check(response, {
    'login responde 200': (r) => r.status === 200,
    'login devuelve JSON': (r) => r.headers['Content-Type']?.includes('application/json'),
    'login encuentra usuario de prueba': () => Array.isArray(body) && body.length === 1,
  });

  sleep(1);
}
