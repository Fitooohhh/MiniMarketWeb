import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = (__ENV.SUPABASE_URL || '').replace(/\/$/, '');
const anonKey = __ENV.SUPABASE_ANON_KEY || '';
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
    http_req_duration: ['p(95)<800', 'p(99)<1500'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  if (!baseUrl || !anonKey) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_ANON_KEY');
  }

  const response = http.get(
    `${baseUrl}/rest/v1/producto?select=id_producto,codigo,nombre,categoria,precio,stock&limit=50`,
    {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      tags: { endpoint: 'catalogo' },
    },
  );

  check(response, {
    'catalogo responde 200': (r) => r.status === 200,
    'catalogo devuelve JSON': (r) => r.headers['Content-Type']?.includes('application/json'),
  });

  sleep(1);
}
