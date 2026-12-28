import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SincronizarGestorUseCase } from './application/use-cases/sincronizar-gestor.use-case';
import { GestorFlotaRepository } from './domain/repositories/gestor-flota.repository';
import { GestorFlotaEntity } from './infrastructure/out/persistence/gestor-flota.entity';
import { TypeOrmGestorFlotaRepository } from './infrastructure/out/persistence/typeorm-gestor-flota.repository';

@Module({
  imports: [TypeOrmModule.forFeature([GestorFlotaEntity])],
  providers: [
    SincronizarGestorUseCase,
    { provide: GestorFlotaRepository, useClass: TypeOrmGestorFlotaRepository },
  ],
})
export class GestoresModule {}
