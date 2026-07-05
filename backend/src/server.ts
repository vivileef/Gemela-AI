import { app } from './app';
import { env } from './config/env';
import { roleService } from './container';

let isShuttingDown = false;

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
        `El puerto ${env.PORT} ya está en uso. Ejecuta "npm run free-port --prefix backend" o cierra el proceso anterior.`,
      );
      process.exit(1);
    }

    throw error;
  });

  const shutdown = (signal: string) => {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;
    console.log(`\nCerrando servidor (${signal})...`);

    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }

    server.close(() => {
      process.exit(0);
    });

    setTimeout(() => {
      console.error('Forzando cierre del servidor.');
      process.exit(1);
    }, 3000).unref();
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

void startServer().catch(async (error) => {
  console.error('Unable to start backend server:', error);
  process.exit(1);
});
