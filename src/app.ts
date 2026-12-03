import express from 'express';
import type { ErrorRequestHandler } from 'express';
import { AccountStore } from './storage/accounts.ts';
import { accountsRouter } from './routes/accounts.ts';
import { transfersRouter } from './routes/transfers.ts';

export function createApp(accounts = new AccountStore()) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/accounts', accountsRouter(accounts));
  app.use('/api/transfers', transfersRouter(accounts));
  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found.' });
  });

  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    const status = error.status;
    if (Number.isInteger(status) && status >= 400 && status < 500) {
      res.status(status).json({ error: error.message });
      return;
    }

    console.error(error);
    res.status(500).json({ error: 'Internal server error.' });
  };
  app.use(handleError);

  return app;
}
