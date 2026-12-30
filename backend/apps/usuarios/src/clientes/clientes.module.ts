import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CodigosActivacionModule } from '../codigos-activacion/codigos-activacion.module';
import { PasswordHasher } from '../shared/application/ports/password-hasher.port';
import { Reloj } from '../shared/application/ports/reloj.port';
import { AutenticacionModule } from '../shared/infrastructure/auth/autenticacion.module';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { ScryptPasswordHasher } from '../shared/infrastructure/security/scrypt-password-hasher';
import { RegistroCuenta } from './application/ports/registro-cuenta.port';
import { IniciarSesionClienteUseCase } from './application/use-cases/iniciar-sesion-cliente.use-case';
import { RegistrarClienteUseCase } from './application/use-cases/registrar-cliente.use-case';
import { ClienteRepository } from './domain/repositories/cliente.repository';
import { ClientesController } from './infrastructure/in/controllers/clientes.controller';
import { ClienteEntity } from './infrastructure/out/persistence/cliente.entity';
import { TypeOrmClienteRepository } from './infrastructure/out/persistence/typeorm-cliente.repository';
import { TypeOrmRegistroCuenta } from './infrastructure/out/persistence/typeorm-registro-cuenta';
import { BajaClienteUseCase } from './application/use-cases/baja-cliente.use-case';

@Module({
  imports: [
    TypeOrmModule.forFeature([ClienteEntity]),
    CodigosActivacionModule,
    AutenticacionModule,
  ],
  controllers: [ClientesController],
  providers: [
    RegistrarClienteUseCase,
    IniciarSesionClienteUseCase,
    BajaClienteUseCase,
    { provide: ClienteRepository, useClass: TypeOrmClienteRepository },
    { provide: RegistroCuenta, useClass: TypeOrmRegistroCuenta },
    { provide: PasswordHasher, useClass: ScryptPasswordHasher },
    { provide: Reloj, useClass: RelojSistema },
  ],
})
export class ClientesModule {}
