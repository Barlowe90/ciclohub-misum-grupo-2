import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reloj } from '../shared/application/ports/reloj.port';
import { AutenticacionModule } from '../shared/infrastructure/auth/autenticacion.module';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { RegistroEstacion } from './application/ports/registro-estacion.port';
import { RegistrarEstacionUseCase } from './application/use-cases/registrar-estacion.use-case';
import { EstacionesController } from './infrastructure/in/controllers/estaciones.controller';
import { EstacionEntity } from './infrastructure/out/persistence/estacion.entity';
import { PuntoAnclajeEntity } from './infrastructure/out/persistence/punto-anclaje.entity';
import { TypeOrmRegistroEstacion } from './infrastructure/out/persistence/typeorm-registro-estacion';

@Module({
  imports: [TypeOrmModule.forFeature([EstacionEntity, PuntoAnclajeEntity]), AutenticacionModule],
  controllers: [EstacionesController],
  providers: [
    RegistrarEstacionUseCase,
    { provide: RegistroEstacion, useClass: TypeOrmRegistroEstacion },
    { provide: Reloj, useClass: RelojSistema },
  ],
})
export class EstacionesModule {}
