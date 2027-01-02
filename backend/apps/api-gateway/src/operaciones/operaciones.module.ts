import { Module } from '@nestjs/common';
import { OperacionesClient } from './operaciones.client';
import { OperacionesController } from './operaciones.controller';

@Module({
  controllers: [OperacionesController],
  providers: [OperacionesClient],
})
export class OperacionesModule {}
