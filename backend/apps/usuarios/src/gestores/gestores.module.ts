import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GestorRepository } from './domain/repositories/gestor.repository';
import { GestorEntity } from './infrastructure/out/persistence/gestor.entity';
import { TypeOrmGestorRepository } from './infrastructure/out/persistence/typeorm-gestor.repository';

@Module({
  imports: [TypeOrmModule.forFeature([GestorEntity])],
  providers: [{ provide: GestorRepository, useClass: TypeOrmGestorRepository }],
  exports: [GestorRepository],
})
export class GestoresModule {}
