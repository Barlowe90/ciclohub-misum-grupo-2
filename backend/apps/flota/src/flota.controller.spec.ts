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

  describe('health', () => {
    it('should return UP status', () => {
      expect(flotaController.health()).toEqual({ status: 'UP' });
    });
  });
});
