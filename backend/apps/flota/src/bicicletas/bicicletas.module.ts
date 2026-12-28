import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BicicletaEntity } from './infrastructure/out/persistence/bicicleta.entity';
import { EstanciaBicicletaEntity } from './infrastructure/out/persistence/estancia-bicicleta.entity';
import { RegistroBicicleta } from './application/ports/registro-bicicleta.port';
import { TypeOrmRegistroBicicleta } from './infrastructure/out/persistence/typeorm-registro-bicicleta';
import { RegistrarBicicletaUseCase } from './application/use-cases/registrar-bicicleta.use-case';
import { Reloj } from '../shared/application/ports/reloj.port';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';

@Module({
  imports: [TypeOrmModule.forFeature([BicicletaEntity, EstanciaBicicletaEntity])],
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
  ],
})
export class BicicletasModule {}
