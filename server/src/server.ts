import http from 'http';
import app from './app';
import { env, requiresExternalFileStorage } from './config/env';
import { isCloudinaryEnabled } from './config/cloudinary';
import { getPool } from './config/database';
import { logger } from './utils/logger';
import { initDb } from './utils/initDb';

const start = async (): Promise<void> => {
  try {
    await getPool().getConnection().then((conn) => {
      conn.release();
    });
    logger.info('Connected to MySQL');

    // Inicializar base de datos
    await initDb();

    if (requiresExternalFileStorage() && !isCloudinaryEnabled()) {
      logger.warn(
        'Cloudinary no está configurado en este entorno de despliegue: el disco del contenedor no es persistente. Añade CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en Railway → Variables (ver server/.env.example). Sin eso, las imágenes antiguas se pierden al redeploy y las nuevas subidas con multimedia pueden responder error hasta configurarlo.'
      );
    }
  } catch (error) {
    logger.error('Failed to connect to MySQL', { error });
    process.exit(1);
  }

  const server = http.createServer(app);
  server.listen(env.port, '0.0.0.0', () => {
    logger.info(`Server listening on port ${env.port}`);
  });
};

void start();
