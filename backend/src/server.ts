import { app } from './app';
import { env } from './config/env';
import { roleService } from './container';

async function startServer(): Promise<void> {
  try {
    await roleService.ensureDefaultRoles();
  } catch (error) {
    console.warn('Role bootstrap skipped at startup:', error);
  }

  app.listen(env.PORT, () => {
    console.log(`GemelaAI backend running on http://localhost:${env.PORT}`);
  });
}

void startServer().catch(async (error) => {
  console.error('Unable to start backend server:', error);
  process.exit(1);
});

process.on('SIGINT', async () => {
  process.exit(0);
});

process.on('SIGTERM', async () => {
  process.exit(0);
});