import { Router } from 'express';
import { parseTicketId } from '../domain/ticket.js';
import type { TicketService } from '../services/ticketService.js';

export function createTicketsRouter(service: TicketService): Router {
  const router = Router();

  router.get('/', (req, res, next) => {
    try {
      const result = service.listTickets(req.query as Record<string, unknown>);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', (req, res, next) => {
    try {
      const id = parseTicketId(req.params.id);
      const ticket = service.getTicketById(id);
      res.status(200).json({ ticket });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', (req, res, next) => {
    try {
      const result = service.createTicket(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', (req, res, next) => {
    try {
      const id = parseTicketId(req.params.id);
      const result = service.updateTicket(id, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/status', (req, res, next) => {
    try {
      const id = parseTicketId(req.params.id);
      const result = service.updateTicketStatus(id, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', (req, res, next) => {
    try {
      const id = parseTicketId(req.params.id);
      const result = service.deleteTicket(id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
