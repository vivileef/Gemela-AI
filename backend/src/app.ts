import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { apiRouter } from './routes';
import { errorMiddleware } from './middleware/error.middleware';
import { notFoundMiddleware } from './middleware/not-found.middleware';

const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
const servesFrontend =
  env.NODE_ENV === 'production' && fs.existsSync(path.join(frontendDistPath, 'index.html'));

export const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = env.CORS_ORIGIN.split(',').map((value) => value.trim());

      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      if (env.NODE_ENV === 'development' && /^http:\/\/localhost:\d+$/.test(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.status(200).json({
    message: 'GemelaAI backend is running.',
  });
});

app.use('/api', apiRouter);

if (servesFrontend) {
  app.use(express.static(frontendDistPath));

  app.get('*', (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }

    res.sendFile(path.join(frontendDistPath, 'index.html'), (error) => {
      if (error) {
        next(error);
      }
    });
  });
} else {
  app.get('/', (_req, res) => {
    res.status(200).json({
      message: 'GemelaAI backend is running.',
    });
  });
}

app.use(notFoundMiddleware);
app.use(errorMiddleware);