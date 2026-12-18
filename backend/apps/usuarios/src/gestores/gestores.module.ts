import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivarGestorUseCase } from './application/use-cases/activar-gestor.use-case';
import { GestorRepository } from './domain/repositories/gestor.repository';
import { GestorEntity } from './infrastructure/out/persistence/gestor.entity';
import { SuscripcionEntity } from './infrastructure/out/persistence/suscripcion.entity';
import { TypeOrmGestorRepository } from './infrastructure/out/persistence/typeorm-gestor.repository';

@Module({
  imports: [TypeOrmModule.forFeature([GestorEntity, SuscripcionEntity])],
  providers: [
    ActivarGestorUseCase,
    {
      provide: GestorRepository,
      useClass: TypeOrmGestorRepository,
    },
  ],
})
export class GestoresModule {}
