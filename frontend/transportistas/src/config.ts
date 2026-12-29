import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// Carga las variables de .env (Node >= 20.12) sin dependencias externas.
const envFile = join(process.cwd(), '.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

export const config = {
  port: Number(process.env.PORT) || 3004,
  jsonServerUrl: process.env.JSON_SERVER_URL || 'http://localhost:3005',
  // Sin SESSION_SECRET se genera uno aleatorio en cada arranque.
  sessionSecret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
  cicloHubUrl: process.env.CICLOHUB_API_URL || 'http://localhost:3006',
  cicloHubToken: process.env.CICLOHUB_API_TOKEN || '',
};
