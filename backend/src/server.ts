import { app } from './app';
import { env } from './config/env';
import { roleService } from './container';

async function startServer(): Promise<void> {
  try {
    await roleService.ensureDefaultRoles();
  } catch (error) {
    console.warn('Role bootstrap skipped at startup:', error);
  }

  const server = app.listen(env.PORT, () => {
    console.log(`GemelaAI backend running on http://localhost:${env.PORT}`);
  });

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `El puerto ${env.PORT} ya está en uso. Cierra el proceso anterior o cambia PORT en backend/.env.`,
      );
      process.exit(1);
    }

    throw error;
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void startServer().catch(async (error) => {
  console.error('Unable to start backend server:', error);
  process.exit(1);
});
