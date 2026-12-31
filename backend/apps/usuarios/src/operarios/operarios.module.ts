import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GestoresModule } from '../gestores/gestores.module';
import { PasswordHasher } from '../shared/application/ports/password-hasher.port';
import { Reloj } from '../shared/application/ports/reloj.port';
import { AutenticacionModule } from '../shared/infrastructure/auth/autenticacion.module';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { ScryptPasswordHasher } from '../shared/infrastructure/security/scrypt-password-hasher';
import { AltaOperarioUseCase } from './application/use-cases/alta-operario.use-case';
import { OperarioRepository } from './domain/repositories/operario.repository';
import { OperariosController } from './infrastructure/in/controllers/operarios.controller';
import { OperarioEntity } from './infrastructure/out/persistence/operario.entity';
import { TypeOrmOperarioRepository } from './infrastructure/out/persistence/typeorm-operario.repository';

@Module({
  imports: [TypeOrmModule.forFeature([OperarioEntity]), GestoresModule, AutenticacionModule],
  controllers: [OperariosController],
  providers: [
    AltaOperarioUseCase,
    { provide: OperarioRepository, useClass: TypeOrmOperarioRepository },
    { provide: PasswordHasher, useClass: ScryptPasswordHasher },
    { provide: Reloj, useClass: RelojSistema },
  ],
})
export class OperariosModule {}
