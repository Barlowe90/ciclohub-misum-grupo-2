import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BicicletaEntity } from './infrastructure/out/persistence/bicicleta.entity';
import { EstanciaBicicletaEntity } from './infrastructure/out/persistence/estancia-bicicleta.entity';
import { RegistroBicicleta } from './application/ports/registro-bicicleta.port';
import { TypeOrmRegistroBicicleta } from './infrastructure/out/persistence/typeorm-registro-bicicleta';
import { RegistrarBicicletaUseCase } from './application/use-cases/registrar-bicicleta.use-case';
import { TransaccionAlquiler } from './application/ports/transaccion-alquiler.port';
import { AlquilarBicicletaUseCase } from './application/use-cases/alquilar-bicicleta.use-case';
import { TypeOrmTransaccionAlquiler } from './infrastructure/out/persistence/typeorm-transaccion-alquiler';
import { Reloj } from '../shared/application/ports/reloj.port';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { AutenticacionModule } from '@app/auth';
import { OperacionesConsumer } from './infrastructure/in/consumers/operaciones.consumer';
import { BicicletasController } from './infrastructure/in/controllers/bicicletas.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([BicicletaEntity, EstanciaBicicletaEntity]),
    AutenticacionModule,
  ],
  controllers: [BicicletasController, OperacionesConsumer],
  providers: [
    RegistrarBicicletaUseCase,
    AlquilarBicicletaUseCase,
    {
      provide: TransaccionAlquiler,
      useClass: TypeOrmTransaccionAlquiler,
    },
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
