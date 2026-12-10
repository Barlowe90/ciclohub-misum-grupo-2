import { Module } from '@nestjs/common';
import { OperacionesController } from './operaciones.controller';
import { OperacionesService } from './operaciones.service';

@Module({
  imports: [],
  controllers: [OperacionesController],
  providers: [OperacionesService],
})
export class OperacionesModule {}
