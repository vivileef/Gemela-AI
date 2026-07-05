import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(root, '.env');

if (!existsSync(envPath)) {
  console.error('Falta backend/.env. Copia backend/.env.example y completa las claves de Supabase.');
  process.exit(1);
}

const env = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#') && line.includes('='))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
);

const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];
const placeholders = ['your-anon-key', 'your-service-role-key', 'PASTE_FROM_SUPABASE_DASHBOARD'];
const missing = required.filter((key) => !env[key] || placeholders.includes(env[key]));

if (missing.length > 0) {
  console.error('Completa estas variables en backend/.env:');
  missing.forEach((key) => console.error(`  - ${key}`));
  console.error('Obtén las claves en: https://supabase.com/dashboard/project/idbxexvmiqnugzwbeywl/settings/api');
  process.exit(1);
}

if (env.SUPABASE_URL.includes('127.0.0.1') || env.SUPABASE_URL.includes('localhost')) {
  console.error('SUPABASE_URL apunta a Supabase local. Usa la URL cloud del proyecto Gemela-AI.');
  process.exit(1);
}

console.log('Supabase configurado correctamente.');
