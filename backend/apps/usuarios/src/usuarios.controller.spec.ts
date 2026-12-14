import { Test, TestingModule } from '@nestjs/testing';
import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from './usuarios.service';

describe('UsuariosController', () => {
  let usuariosController: UsuariosController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [UsuariosController],
      providers: [UsuariosService],
    }).compile();

    usuariosController = app.get<UsuariosController>(UsuariosController);
  });

  describe('health', () => {
    it('should return UP status', () => {
      expect(usuariosController.health()).toEqual({ status: 'UP' });
    });
  });
});
