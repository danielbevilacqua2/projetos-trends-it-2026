import { AppError } from '../errors/AppError.js';
import type { ContactRepository, ContactRow } from '../repositories/contactRepository.js';

export interface ContactInput {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  company?: unknown;
  notes?: unknown;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseContactId(rawId: string): number {
  if (!/^\d+$/.test(rawId)) {
    throw new AppError(400, 'INVALID_ID', 'ID de contato inválido.');
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', 'ID de contato inválido.');
  }
  return id;
}

function validateContactInput(input: ContactInput) {
  const details: Record<string, string> = {};

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const company = typeof input.company === 'string' ? input.company.trim() : '';
  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';

  if (name.length < 2 || name.length > 100) {
    details.name = 'O nome do contato deve ter entre 2 e 100 caracteres.';
  }

  if (email && (email.length > 150 || !EMAIL_REGEX.test(email))) {
    details.email = 'Informe um endereço de e-mail válido.';
  }

  if (phone.length > 30) {
    details.phone = 'O telefone deve ter no máximo 30 caracteres.';
  }

  if (company.length > 120) {
    details.company = 'Empresa/cargo deve ter no máximo 120 caracteres.';
  }

  if (notes.length > 1000) {
    details.notes = 'As notas devem ter no máximo 1000 caracteres.';
  }

  if (Object.keys(details).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os dados do contato.', details);
  }

  return { name, email, phone, company, notes };
}

export class ContactService {
  constructor(private readonly contactRepository: ContactRepository) {}

  list(userId: number, search?: string): ContactRow[] {
    return this.contactRepository.listByUser(userId, search);
  }

  getById(rawId: string, userId: number): ContactRow {
    const id = parseContactId(rawId);
    const contact = this.contactRepository.findByIdAndUser(id, userId);
    if (!contact) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Contato não encontrado.');
    }
    return contact;
  }

  create(userId: number, input: ContactInput): ContactRow {
    const validated = validateContactInput(input);
    const now = new Date().toISOString();
    // RI-003: user_id vem exclusivamente do usuário autenticado via JWT
    return this.contactRepository.create({
      user_id: userId,
      ...validated,
      created_at: now,
      updated_at: now,
    });
  }

  update(rawId: string, userId: number, input: ContactInput): ContactRow {
    const id = parseContactId(rawId);
    const validated = validateContactInput(input);
    const updated = this.contactRepository.update(id, userId, {
      ...validated,
      updated_at: new Date().toISOString(),
    });
    if (!updated) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Contato não encontrado.');
    }
    return updated;
  }

  remove(rawId: string, userId: number): void {
    const id = parseContactId(rawId);
    const removed = this.contactRepository.remove(id, userId);
    if (!removed) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Contato não encontrado.');
    }
  }
}
