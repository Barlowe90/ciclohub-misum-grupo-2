import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BicicletaEntity } from './infrastructure/out/persistence/bicicleta.entity';
import { EstanciaBicicletaEntity } from './infrastructure/out/persistence/estancia-bicicleta.entity';
import { RegistroBicicleta } from './application/ports/registro-bicicleta.port';
import { TypeOrmRegistroBicicleta } from './infrastructure/out/persistence/typeorm-registro-bicicleta';
import { RegistrarBicicletaUseCase } from './application/use-cases/registrar-bicicleta.use-case';
import { Reloj } from '../shared/application/ports/reloj.port';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { AutenticacionModule } from '@app/auth';
import { BicicletasController } from './infrastructure/in/controllers/bicicletas.controller';

import { EstacionesModule } from '../estaciones/estaciones.module';
import { BicicletaRepository } from './domain/repositories/bicicleta.repository';
import { TypeOrmBicicletaRepository } from './infrastructure/out/persistence/typeorm-bicicleta.repository';
import { BajaBicicletaUseCase } from './application/use-cases/baja-bicicleta.use-case';

@Module({
  imports: [
    TypeOrmModule.forFeature([BicicletaEntity, EstanciaBicicletaEntity]),
    AutenticacionModule,
    EstacionesModule,
  ],
  controllers: [BicicletasController],
  providers: [
    RegistrarBicicletaUseCase,
    {
      provide: RegistroBicicleta,
      useClass: TypeOrmRegistroBicicleta,
    },
    {
      provide: Reloj,
      useClass: RelojSistema,
    },
    BajaBicicletaUseCase,
    {
      provide: BicicletaRepository,
      useClass: TypeOrmBicicletaRepository,
    },
  ],
})
export class BicicletasModule {}
