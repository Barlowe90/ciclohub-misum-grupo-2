import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PasswordHasher } from '../shared/application/ports/password-hasher.port';
import { AutenticacionModule } from '../shared/infrastructure/auth/autenticacion.module';
import { ScryptPasswordHasher } from '../shared/infrastructure/security/scrypt-password-hasher';
import { IniciarSesionAdministradorUseCase } from './application/use-cases/iniciar-sesion-administrador.use-case';
import { AdministradorRepository } from './domain/repositories/administrador.repository';
import { AdministradoresController } from './infrastructure/in/controllers/administradores.controller';
import { AdministradorEntity } from './infrastructure/out/persistence/administrador.entity';
import { TypeOrmAdministradorRepository } from './infrastructure/out/persistence/typeorm-administrador.repository';
import { AdministradorSeeder } from './infrastructure/out/persistence/administrador.seeder';

@Module({
  imports: [TypeOrmModule.forFeature([AdministradorEntity]), AutenticacionModule],
  controllers: [AdministradoresController],
  providers: [
    AdministradorSeeder,
    IniciarSesionAdministradorUseCase,
    { provide: AdministradorRepository, useClass: TypeOrmAdministradorRepository },
    { provide: PasswordHasher, useClass: ScryptPasswordHasher },
  ],
})
export class AdministradoresModule {}
