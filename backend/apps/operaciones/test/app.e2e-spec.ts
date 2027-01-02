import { EventBus } from '@app/shared-kernel';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { OperacionesModule } from './../src/operaciones.module';
import { App } from 'supertest/types';
import { BusEnMemoria } from './bus-en-memoria';

describe('OperacionesController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [OperacionesModule],
    })
      .overrideProvider(EventBus)
      .useValue(new BusEnMemoria())
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'UP' });
  });

  afterEach(async () => {
    await app.close();
  });
});
