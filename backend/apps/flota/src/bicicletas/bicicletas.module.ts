import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BicicletaEntity } from './infrastructure/out/persistence/bicicleta.entity';
import { EstanciaBicicletaEntity } from './infrastructure/out/persistence/estancia-bicicleta.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BicicletaEntity, EstanciaBicicletaEntity])],
})
export class BicicletasModule {}
