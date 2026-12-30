import type { DatabaseSync } from 'node:sqlite';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { AppError } from './domain/ticket.js';
import { TicketRepository } from './repositories/ticketRepository.js';
import { createTicketsRouter } from './routes/tickets.js';
import { TicketService } from './services/ticketService.js';

export function createApp(db: DatabaseSync) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const repository = new TicketRepository(db);
  const service = new TicketService(repository);
  app.use('/api/tickets', createTicketsRouter(service));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Rota não encontrada.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        ...(err.fields ? { fields: err.fields } : {}),
      });
      return;
    }

    if (
      err instanceof SyntaxError &&
      typeof (err as { status?: unknown }).status === 'number' &&
      (err as { status?: number }).status === 400
    ) {
      res.status(400).json({ error: 'JSON malformado na requisição.' });
      return;
    }

    res.status(500).json({ error: 'Erro interno no servidor.' });
  });

  return app;
}
