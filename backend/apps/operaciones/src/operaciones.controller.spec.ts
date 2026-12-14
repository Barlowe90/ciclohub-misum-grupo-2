import { Test, TestingModule } from '@nestjs/testing';
import { OperacionesController } from './operaciones.controller';
import { OperacionesService } from './operaciones.service';

describe('OperacionesController', () => {
  let operacionesController: OperacionesController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [OperacionesController],
      providers: [OperacionesService],
    }).compile();

    operacionesController = app.get<OperacionesController>(OperacionesController);
  });

  describe('health', () => {
    it('should return UP status', () => {
      expect(operacionesController.health()).toEqual({ status: 'UP' });
    });
  });
});
