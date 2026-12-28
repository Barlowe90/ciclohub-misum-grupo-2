import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BicicletaEntity } from './infrastructure/out/persistence/bicicleta.entity';
import { EstanciaBicicletaEntity } from './infrastructure/out/persistence/estancia-bicicleta.entity';
import { RegistroBicicleta } from './application/ports/registro-bicicleta.port';
import { TypeOrmRegistroBicicleta } from './infrastructure/out/persistence/typeorm-registro-bicicleta';

@Module({
  imports: [TypeOrmModule.forFeature([BicicletaEntity, EstanciaBicicletaEntity])],
  providers: [
    {
      provide: RegistroBicicleta,
      useClass: TypeOrmRegistroBicicleta,
    },
  ],
})
export class BicicletasModule {}
