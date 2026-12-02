import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

const server = app.listen(env.PORT, () => {
  console.log(`🚀 LifeBridge API server running on ${env.API_URL} (PORT ${env.PORT})`);
  console.log(`📚 OpenAPI Swagger UI available at ${env.API_URL}/api/docs`);
});

async function shutdown() {
  console.log('Shutting down LifeBridge API server...');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
