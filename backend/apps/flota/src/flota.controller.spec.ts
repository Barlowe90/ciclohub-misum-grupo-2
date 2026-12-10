import { Test, TestingModule } from '@nestjs/testing';
import { FlotaController } from './flota.controller';
import { FlotaService } from './flota.service';

describe('FlotaController', () => {
  let flotaController: FlotaController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [FlotaController],
      providers: [FlotaService],
    }).compile();

    flotaController = app.get<FlotaController>(FlotaController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(flotaController.getHello()).toBe('Hello World!');
    });
  });
});
