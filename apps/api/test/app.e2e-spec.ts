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
});
