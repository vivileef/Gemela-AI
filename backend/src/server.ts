import { app } from './app';
import { env } from './config/env';
import { prisma, roleService } from './container';

async function startServer(): Promise<void> {
  await roleService.ensureDefaultRoles();

  app.listen(env.PORT, () => {
    console.log(`GemelaAI backend running on http://localhost:${env.PORT}`);
  });
}

void startServer().catch(async (error) => {
  console.error('Unable to start backend server:', error);
  await prisma.$disconnect().catch(() => undefined);
  process.exit(1);
});

process.on('SIGINT', async () => {
  await prisma.$disconnect().catch(() => undefined);
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect().catch(() => undefined);
  process.exit(0);
});