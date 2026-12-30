import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, type AppInstance } from '../app.js';

const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
]);

describe('SpaceHub API Integration Tests', () => {
  let instance: AppInstance;
  let tempUploadDir: string;

  beforeEach(async () => {
    tempUploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'spacehub-uploads-'));
    instance = createApp({
      config: {
        databasePath: ':memory:',
        uploadDir: tempUploadDir,
        jwtSecret: 'integration-test-jwt-secret-key-2026',
        corsOrigins: ['http://localhost:5173'],
        maxUploadBytes: 2 * 1024 * 1024,
      },
    });
  });

  afterEach(async () => {
    instance.close();
    await fs.rm(tempUploadDir, { recursive: true, force: true });
  });

  async function registerUser(payload: {
    name: string;
    email: string;
    password: string;
    role: 'HOST' | 'GUEST';
  }) {
    const res = await request(instance.app).post('/api/auth/register').send(payload);
    expect(res.status).toBe(201);
    return res.body as { token: string; user: { id: number; name: string; email: string; role: string } };
  }

  async function createSampleSpace(hostToken: string, overrides?: Partial<Record<string, string>>) {
    const res = await request(instance.app)
      .post('/api/spaces')
      .set('Authorization', `Bearer ${hostToken}`)
      .field('title', overrides?.title ?? 'Studio Coworking Paulista')
      .field(
        'description',
        overrides?.description ?? 'Ambiente moderno com internet fibra e sala privativa para equipes.',
      )
      .field('location', overrides?.location ?? 'São Paulo - Bela Vista')
      .field('pricePerNight', overrides?.pricePerNight ?? '250')
      .field('amenities', overrides?.amenities ?? JSON.stringify(['Wi-Fi', 'Ar-condicionado', 'Sala de Reunião']))
      .attach('image', VALID_PNG_BUFFER, { filename: 'studio.png', contentType: 'image/png' });

    return res;
  }

  it('RF-001 & RI-003: registers HOST/GUEST, emits JWT, never exposes password_hash, enforces 401/403', async () => {
    const host = await registerUser({
      name: 'Clara Anfitriã',
      email: 'CLARA@SpaceHub.com ',
      password: 'Password123!',
      role: 'HOST',
    });

    expect(host.user.email).toBe('clara@spacehub.com');
    expect(host.user.role).toBe('HOST');
    expect('password_hash' in host.user).toBe(false);

    const guest = await registerUser({
      name: 'Diego Hóspede',
      email: 'diego@spacehub.com',
      password: 'Password123!',
      role: 'GUEST',
    });

    // Unauthenticated -> 401
    const unauthRes = await request(instance.app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    // GUEST trying to create a space -> 403 Forbidden
    const forbiddenRes = await request(instance.app)
      .post('/api/spaces')
      .set('Authorization', `Bearer ${guest.token}`)
      .field('title', 'Tentativa Indevida')
      .field('description', 'Hóspede não pode criar anúncios de espaços.')
      .field('location', 'Rio de Janeiro')
      .field('pricePerNight', '100')
      .attach('image', VALID_PNG_BUFFER, { filename: 'photo.png', contentType: 'image/png' });

    expect(forbiddenRes.status).toBe(403);
  });

  it('RF-002, RI-002 & RI-005: HOST CRUD spaces with image upload, anti-IDOR and upload security', async () => {
    const hostA = await registerUser({
      name: 'Host A',
      email: 'hosta@spacehub.com',
      password: 'Password123!',
      role: 'HOST',
    });
    const hostB = await registerUser({
      name: 'Host B',
      email: 'hostb@spacehub.com',
      password: 'Password123!',
      role: 'HOST',
    });

    // Create valid space
    const createRes = await createSampleSpace(hostA.token);
    expect(createRes.status).toBe(201);
    const spaceId = createRes.body.space.id;
    expect(createRes.body.space.imageUrl).toMatch(/^\/uploads\/.+\.png$/);

    // Reject disguised executable upload (RI-005)
    const badUploadRes = await request(instance.app)
      .post('/api/spaces')
      .set('Authorization', `Bearer ${hostA.token}`)
      .field('title', 'Espaço Suspeito')
      .field('description', 'Tentativa de enviar um script disfarçado de imagem PNG.')
      .field('location', 'Curitiba')
      .field('pricePerNight', '150')
      .attach('image', Buffer.from('#!/bin/bash\nrm -rf /'), {
        filename: 'evil.png',
        contentType: 'image/png',
      });
    expect(badUploadRes.status).toBe(400);

    // Anti-IDOR: Host B cannot edit or delete Host A's space (RI-002)
    const idorEdit = await request(instance.app)
      .put(`/api/spaces/${spaceId}`)
      .set('Authorization', `Bearer ${hostB.token}`)
      .send({ title: 'Hackeado pelo Host B' });
    expect(idorEdit.status).toBe(403);

    const idorDelete = await request(instance.app)
      .delete(`/api/spaces/${spaceId}`)
      .set('Authorization', `Bearer ${hostB.token}`);
    expect(idorDelete.status).toBe(403);

    // Host A can edit and delete own space
    const editRes = await request(instance.app)
      .put(`/api/spaces/${spaceId}`)
      .set('Authorization', `Bearer ${hostA.token}`)
      .field('title', 'Studio Coworking Paulista Atualizado')
      .field('pricePerNight', '320');
    expect(editRes.status).toBe(200);
    expect(editRes.body.space.title).toBe('Studio Coworking Paulista Atualizado');
    expect(editRes.body.space.pricePerNight).toBe(320);

    const deleteRes = await request(instance.app)
      .delete(`/api/spaces/${spaceId}`)
      .set('Authorization', `Bearer ${hostA.token}`);
    expect(deleteRes.status).toBe(200);
  });

  it('RF-003, RF-004 & RI-001: dynamic availability search, atomic booking calculation and concurrency lock', async () => {
    const host = await registerUser({
      name: 'Host SP',
      email: 'hostsp@spacehub.com',
      password: 'Password123!',
      role: 'HOST',
    });
    const guest1 = await registerUser({
      name: 'Guest 1',
      email: 'guest1@spacehub.com',
      password: 'Password123!',
      role: 'GUEST',
    });
    const guest2 = await registerUser({
      name: 'Guest 2',
      email: 'guest2@spacehub.com',
      password: 'Password123!',
      role: 'GUEST',
    });

    const space1Res = await createSampleSpace(host.token, {
      title: 'Espaço X Paulista',
      location: 'São Paulo - Paulista',
      pricePerNight: '200',
      amenities: JSON.stringify(['Wi-Fi', 'Estacionamento']),
    });
    const space1Id = space1Res.body.space.id;

    await createSampleSpace(host.token, {
      title: 'Loft Criativo Pinheiros',
      location: 'São Paulo - Pinheiros',
      pricePerNight: '350',
      amenities: JSON.stringify(['Wi-Fi', 'Ar-condicionado']),
    });

    // Book Space X from 2027-05-10 to 2027-05-12 (2 nights * 200 = 400)
    const bookingRes = await request(instance.app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guest1.token}`)
      .send({
        spaceId: space1Id,
        checkIn: '2027-05-10',
        checkOut: '2027-05-12',
      });

    expect(bookingRes.status).toBe(201);
    expect(bookingRes.body.booking.nights).toBe(2);
    expect(bookingRes.body.booking.totalPrice).toBe(400);
    expect(bookingRes.body.booking.status).toBe('CONFIRMED');

    // RF-003: Search 2027-05-11 to 2027-05-13 must NOT include Space X
    const searchOverlap = await request(instance.app)
      .get('/api/spaces')
      .query({ checkIn: '2027-05-11', checkOut: '2027-05-13' });
    expect(searchOverlap.status).toBe(200);
    expect(searchOverlap.body.spaces.map((s: { id: number }) => s.id)).not.toContain(space1Id);

    // Adjacent checkout=checkin (2027-05-12 to 2027-05-14) MUST include Space X
    const searchAdjacent = await request(instance.app)
      .get('/api/spaces')
      .query({ checkIn: '2027-05-12', checkOut: '2027-05-14', amenities: 'Wi-Fi,Estacionamento' });
    expect(searchAdjacent.status).toBe(200);
    expect(searchAdjacent.body.spaces.map((s: { id: number }) => s.id)).toContain(space1Id);

    // RF-004: Direct overlapping booking returns 409 Conflict
    const conflictRes = await request(instance.app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guest2.token}`)
      .send({
        spaceId: space1Id,
        checkIn: '2027-05-11',
        checkOut: '2027-05-13',
      });
    expect(conflictRes.status).toBe(409);

    // RI-001: Concurrent booking requests for the exact same free dates -> strictly 1 succeeds (201), rest 409
    const concurrentResults = await Promise.all([
      request(instance.app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${guest1.token}`)
        .send({ spaceId: space1Id, checkIn: '2027-06-01', checkOut: '2027-06-04' }),
      request(instance.app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${guest2.token}`)
        .send({ spaceId: space1Id, checkIn: '2027-06-01', checkOut: '2027-06-04' }),
      request(instance.app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${guest1.token}`)
        .send({ spaceId: space1Id, checkIn: '2027-06-02', checkOut: '2027-06-05' }),
    ]);

    const statuses = concurrentResults.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409, 409]);

    // RI-005: SQL Injection payload in location query returns empty safely
    const sqliRes = await request(instance.app)
      .get('/api/spaces')
      .query({ location: "' OR '1'='1" });
    expect(sqliRes.status).toBe(200);
    expect(sqliRes.body.spaces).toEqual([]);
  });

  it('RF-005: separates active bookings from history and frees dates upon cancellation', async () => {
    const host = await registerUser({
      name: 'Host RJ',
      email: 'hostrj@spacehub.com',
      password: 'Password123!',
      role: 'HOST',
    });
    const guest = await registerUser({
      name: 'Guest RJ',
      email: 'guestrj@spacehub.com',
      password: 'Password123!',
      role: 'GUEST',
    });
    const otherGuest = await registerUser({
      name: 'Outro Guest',
      email: 'outro@spacehub.com',
      password: 'Password123!',
      role: 'GUEST',
    });

    const spaceRes = await createSampleSpace(host.token, { title: 'Sala Executiva Botafogo' });
    const spaceId = spaceRes.body.space.id;

    const bookingRes = await request(instance.app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guest.token}`)
      .send({ spaceId, checkIn: '2027-08-10', checkOut: '2027-08-13' });
    const bookingId = bookingRes.body.booking.id;

    // Active before cancellation
    const myBefore = await request(instance.app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${guest.token}`);
    expect(myBefore.status).toBe(200);
    expect(myBefore.body.active).toHaveLength(1);
    expect(myBefore.body.history).toHaveLength(0);
    expect(myBefore.body.active[0].space.title).toBe('Sala Executiva Botafogo');

    // Another user cannot cancel (RI-002)
    const idorCancel = await request(instance.app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherGuest.token}`);
    expect(idorCancel.status).toBe(403);

    // Owner cancels future booking
    const cancelRes = await request(instance.app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${guest.token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('CANCELLED');

    // Now moved to history
    const myAfter = await request(instance.app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${guest.token}`);
    expect(myAfter.body.active).toHaveLength(0);
    expect(myAfter.body.history).toHaveLength(1);
    expect(myAfter.body.history[0].status).toBe('CANCELLED');

    // Dates are free again for another guest
    const rebookRes = await request(instance.app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${otherGuest.token}`)
      .send({ spaceId, checkIn: '2027-08-10', checkOut: '2027-08-13' });
    expect(rebookRes.status).toBe(201);
  });

  it('Task 10 (50/50 Edge Cases): rejects >2MB upload (413), self-booking (400), past dates (400), and allows HOST booking another HOST space (201)', async () => {
    const hostA = await registerUser({
      name: 'Host Alpha',
      email: 'alpha@spacehub.com',
      password: 'Password123!',
      role: 'HOST',
    });
    const hostB = await registerUser({
      name: 'Host Beta',
      email: 'beta@spacehub.com',
      password: 'Password123!',
      role: 'HOST',
    });

    // Oversized upload (> 2MB) -> 413 Payload Too Large
    const oversizedPng = Buffer.concat([
      VALID_PNG_BUFFER,
      Buffer.alloc(2 * 1024 * 1024 + 1024, 0x00),
    ]);
    const tooLargeRes = await request(instance.app)
      .post('/api/spaces')
      .set('Authorization', `Bearer ${hostA.token}`)
      .field('title', 'Espaço Foto Gigante')
      .field('description', 'Teste de rejeição de upload acima de 2MB via HTTP multipart.')
      .field('location', 'São Paulo - Jardins')
      .field('pricePerNight', '400')
      .attach('image', oversizedPng, { filename: 'huge.png', contentType: 'image/png' });
    expect(tooLargeRes.status).toBe(413);

    // Create valid space for Host A
    const spaceRes = await createSampleSpace(hostA.token, {
      title: 'Auditório Paulista',
      pricePerNight: '300',
    });
    const spaceId = spaceRes.body.space.id;

    // Self-booking by Host A -> 400
    const selfBookRes = await request(instance.app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${hostA.token}`)
      .send({ spaceId, checkIn: '2027-09-10', checkOut: '2027-09-12' });
    expect(selfBookRes.status).toBe(400);
    expect(selfBookRes.body.error.code).toBe('SELF_BOOKING_NOT_ALLOWED');

    // Past date booking -> 400
    const pastBookRes = await request(instance.app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${hostB.token}`)
      .send({ spaceId, checkIn: '2020-01-10', checkOut: '2020-01-12' });
    expect(pastBookRes.status).toBe(400);
    expect(pastBookRes.body.error.code).toBe('PAST_DATE_NOT_ALLOWED');

    // Host B booking Host A's space -> 201 Allowed
    const hostToHostRes = await request(instance.app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${hostB.token}`)
      .send({ spaceId, checkIn: '2027-09-10', checkOut: '2027-09-12' });
    expect(hostToHostRes.status).toBe(201);
    expect(hostToHostRes.body.booking.totalPrice).toBe(600);
  });
});
