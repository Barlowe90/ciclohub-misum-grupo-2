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

    operacionesController = app.get<OperacionesController>(
      OperacionesController,
    );
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(operacionesController.getHello()).toBe('Hello World!');
    });
  });
});
