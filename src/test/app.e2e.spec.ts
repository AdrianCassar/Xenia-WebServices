import { INestApplication, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { App } from 'supertest/types';

let server: MongoMemoryServer;
let app: INestApplication<App>;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  process.env.MONGO_URI = server.getUri();

  const { XeniaModule } = await import('src/xenia.module');

  const moduleRef = await Test.createTestingModule({
    imports: [XeniaModule],
  }).compile();

  app = moduleRef.createNestApplication({ rawBody: true, logger: false });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  await app.init();
}, 120_000);

afterAll(async () => {
  await app?.close();
  await server?.stop();
});

describe('App (e2e)', () => {
  it('starts and serves the API', async () => {
    await request(app.getHttpServer())
      .get('/v1/title/4D5307E6/sessions/8000000000000001')
      .expect(404);
  });
});
