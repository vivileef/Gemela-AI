import path from 'node:path';
import { config as loadEnv } from 'dotenv';

const backendEnvPath = path.resolve(__dirname, '../../.env');
loadEnv({ path: backendEnvPath });
