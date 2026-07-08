import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
config({ path: path.resolve(backendRoot, '.env') });

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en backend/.env');
  process.exit(1);
}

console.log(`Comprobando Supabase en ${new URL(url).host} ...`);

try {
  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error } = await supabase.from('roles').select('id').limit(1);

  if (error) {
    console.error('Supabase respondió con error:', error.message);
    console.error('¿Ejecutaste el SQL del esquema en el dashboard de Supabase?');
    process.exit(1);
  }

  console.log('Conexión OK. La tabla roles responde correctamente.');
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' &&
    error !== null &&
    'cause' in error &&
    typeof error.cause === 'object' &&
    error.cause !== null &&
    'code' in error.cause
      ? String(error.cause.code)
      : '';

  console.error('No se pudo conectar con Supabase:', message, code ? `(${code})` : '');
  console.error('Revisa internet, VPN/firewall y que el proyecto no esté pausado.');
  process.exit(1);
}
