import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reloj } from '../shared/application/ports/reloj.port';
import { AutenticacionModule } from '@app/auth';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { RegistroEstacion } from './application/ports/registro-estacion.port';
import { RegistrarEstacionUseCase } from './application/use-cases/registrar-estacion.use-case';
import { EstacionesController } from './infrastructure/in/controllers/estaciones.controller';
import { EstacionEntity } from './infrastructure/out/persistence/estacion.entity';
import { PuntoAnclajeEntity } from './infrastructure/out/persistence/punto-anclaje.entity';
import { TypeOrmRegistroEstacion } from './infrastructure/out/persistence/typeorm-registro-estacion';
import { EstacionRepository } from './domain/repositories/estacion.repository';
import { TypeOrmEstacionRepository } from './infrastructure/out/persistence/typeorm-estacion.repository';

@Module({
  imports: [TypeOrmModule.forFeature([EstacionEntity, PuntoAnclajeEntity]), AutenticacionModule],
  controllers: [EstacionesController],
  providers: [
    RegistrarEstacionUseCase,
    { provide: RegistroEstacion, useClass: TypeOrmRegistroEstacion },
    { provide: Reloj, useClass: RelojSistema },
    {
      provide: EstacionRepository,
      useClass: TypeOrmEstacionRepository,
    },
  ],
  exports: [EstacionRepository],
})
export class EstacionesModule {}
