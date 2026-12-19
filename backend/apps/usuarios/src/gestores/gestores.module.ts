import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivarGestorUseCase } from './application/use-cases/activar-gestor.use-case';
import { GestorRepository } from './domain/repositories/gestor.repository';
import { GestorEntity } from './infrastructure/out/persistence/gestor.entity';
import { SuscripcionEntity } from './infrastructure/out/persistence/suscripcion.entity';
import { TypeOrmGestorRepository } from './infrastructure/out/persistence/typeorm-gestor.repository';
import { Reloj } from '../shared/application/ports/reloj.port';
import { AutenticacionModule } from '../shared/infrastructure/auth/autenticacion.module';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { GestoresController } from './infrastructure/in/controllers/gestores.controller';

@Module({
  imports: [TypeOrmModule.forFeature([GestorEntity, SuscripcionEntity]), AutenticacionModule],
  controllers: [GestoresController],

  providers: [
    ActivarGestorUseCase,
    { provide: Reloj, useClass: RelojSistema },
    {
      provide: GestorRepository,
      useClass: TypeOrmGestorRepository,
    },
  ],
  exports: [GestorRepository],
})
export class GestoresModule {}
