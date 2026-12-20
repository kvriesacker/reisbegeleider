// Needs a running Postgres with migrations + seed applied (DATABASE_URL). CI runs this against a service container.
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health', () => {
    return request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok' });
  });

  it('GET /api/trips returns seeded trips with guides', async () => {
    const res = await request(app.getHttpServer()).get('/api/trips').expect(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('guides');
  });

  it('GET /api/guides/:id returns 404 for unknown id', () => {
    return request(app.getHttpServer()).get('/api/guides/999999').expect(404);
  });

  it('PATCH /api/guides/:id updates the profile', async () => {
    const res = await request(app.getHttpServer())
      .patch('/api/guides/1')
      .send({ shirtSize: 'L', status: 'Inactief' })
      .expect(200);
    expect(res.body.shirtSize).toBe('L');
    expect(res.body.status).toBe('Actief'); // not editable
  });

  it('POST /api/applications refuses a duplicate sign-up', async () => {
    await request(app.getHttpServer()).post('/api/applications').send({ guideId: 5, tripId: 108 }).expect(201);
    await request(app.getHttpServer()).post('/api/applications').send({ guideId: 5, tripId: 108 }).expect(400);
  });

  it('GET /api/planning returns trips, guides and applications', async () => {
    const res = await request(app.getHttpServer()).get('/api/planning').expect(200);
    expect(res.body.trips[0]).toHaveProperty('guideIds');
    expect(res.body.guides.length).toBeGreaterThan(0);
    expect(res.body.applications.length).toBeGreaterThan(0);
  });

  it('PUT /api/trips/:tripId/guides/:guideId only selects candidates', async () => {
    // Guide 4 applied for trip 103 (Fjorden per kajak), guide 1 did not.
    await request(app.getHttpServer()).put('/api/trips/103/guides/1').expect(400);
    const res = await request(app.getHttpServer()).put('/api/trips/103/guides/4').expect(200);
    expect(res.body.guideIds).toContain(4);
    expect(res.body.application.status).toBe('Goedgekeurd');
    // Trip 103 needs one guide, so the second candidate (guide 2) is refused.
    await request(app.getHttpServer()).put('/api/trips/103/guides/2').expect(400);
    const del = await request(app.getHttpServer()).delete('/api/trips/103/guides/4').expect(200);
    expect(del.body.guideIds).not.toContain(4);
    expect(del.body.application.status).toBe('In behandeling');
  });

  it('GET /api/trips/:id includes the trips each guide is selected for', async () => {
    const res = await request(app.getHttpServer()).get('/api/trips/110').expect(200);
    const guide = res.body.guides.find((g: { id: number }) => g.id === 6);
    expect(guide.trips.map((t: { id: number }) => t.id)).toEqual(expect.arrayContaining([104, 110]));
  });

  it('PATCH /api/trips/:id sets guidesNeeded, not below the selected count', async () => {
    await request(app.getHttpServer()).patch('/api/trips/110').send({ guidesNeeded: 1 }).expect(400); // has 2 guides
    await request(app.getHttpServer()).patch('/api/trips/110').send({ guidesNeeded: 0 }).expect(400);
    const res = await request(app.getHttpServer()).patch('/api/trips/110').send({ guidesNeeded: 3 }).expect(200);
    expect(res.body.guidesNeeded).toBe(3);
    await request(app.getHttpServer()).patch('/api/trips/110').send({ guidesNeeded: 2 }).expect(200);
  });
});
