import { Module } from '@nestjs/common';
import { FlotaClient } from './flota.client';
import { FlotaController } from './flota.controller';

@Module({
  controllers: [FlotaController],
  providers: [FlotaClient],
})
export class FlotaModule {}
