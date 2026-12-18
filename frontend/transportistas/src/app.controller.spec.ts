import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('home', () => {
    it('should render the home view title', () => {
      expect(appController.getHome()).toEqual({ title: 'Inicio' });
    });
  });

  describe('health', () => {
    it('should return UP status', () => {
      expect(appController.health()).toEqual({ status: 'UP' });
    });
  });
});
