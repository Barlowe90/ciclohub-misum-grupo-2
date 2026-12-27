import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CodigosActivacionModule } from '../codigos-activacion/codigos-activacion.module';
import { GestoresModule } from '../gestores/gestores.module';
import { PasswordHasher } from '../shared/application/ports/password-hasher.port';
import { Reloj } from '../shared/application/ports/reloj.port';
import { AutenticacionModule } from '../shared/infrastructure/auth/autenticacion.module';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { ScryptPasswordHasher } from '../shared/infrastructure/security/scrypt-password-hasher';
import { ConsultaClientes } from './application/ports/consulta-clientes.port';
import { RegistroCuenta } from './application/ports/registro-cuenta.port';
import { ConsultarClienteUseCase } from './application/use-cases/consultar-cliente.use-case';
import { IniciarSesionClienteUseCase } from './application/use-cases/iniciar-sesion-cliente.use-case';
import { ListarClientesUseCase } from './application/use-cases/listar-clientes.use-case';
import { RegistrarClienteUseCase } from './application/use-cases/registrar-cliente.use-case';
import { ClienteRepository } from './domain/repositories/cliente.repository';
import { ClientesController } from './infrastructure/in/controllers/clientes.controller';
import { ConsultaClientesController } from './infrastructure/in/controllers/consulta-clientes.controller';
import { ClienteEntity } from './infrastructure/out/persistence/cliente.entity';
import { TypeOrmClienteRepository } from './infrastructure/out/persistence/typeorm-cliente.repository';
import { TypeOrmConsultaClientes } from './infrastructure/out/persistence/typeorm-consulta-clientes';
import { TypeOrmRegistroCuenta } from './infrastructure/out/persistence/typeorm-registro-cuenta';

@Module({
  imports: [
    TypeOrmModule.forFeature([ClienteEntity]),
    CodigosActivacionModule,
    GestoresModule,
    AutenticacionModule,
  ],
  controllers: [ClientesController, ConsultaClientesController],
  providers: [
    RegistrarClienteUseCase,
    IniciarSesionClienteUseCase,
    ListarClientesUseCase,
    ConsultarClienteUseCase,
    { provide: ClienteRepository, useClass: TypeOrmClienteRepository },
    { provide: ConsultaClientes, useClass: TypeOrmConsultaClientes },
    { provide: RegistroCuenta, useClass: TypeOrmRegistroCuenta },
    { provide: PasswordHasher, useClass: ScryptPasswordHasher },
    { provide: Reloj, useClass: RelojSistema },
  ],
})
export class ClientesModule {}
