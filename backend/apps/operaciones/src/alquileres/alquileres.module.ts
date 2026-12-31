import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reloj } from '../shared/application/ports/reloj.port';
import { AutenticacionModule } from '@app/auth';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { ConfirmarAlquilerUseCase } from './application/use-cases/confirmar-alquiler.use-case';
import { GuardarLimitesUsoUseCase } from './application/use-cases/guardar-limites-uso.use-case';
import { ObtenerAlquilerUseCase } from './application/use-cases/obtener-alquiler.use-case';
import { RechazarAlquilerUseCase } from './application/use-cases/rechazar-alquiler.use-case';
import { SolicitarAlquilerUseCase } from './application/use-cases/solicitar-alquiler.use-case';
import { AlquilerRepository } from './domain/repositories/alquiler.repository';
import { CuentaUsuarioRepository } from './domain/repositories/cuenta-usuario.repository';
import { LimitesUsoRepository } from './domain/repositories/limites-uso.repository';
import { FlotaConsumer } from './infrastructure/in/consumers/flota.consumer';
import { UsuariosConsumer } from './infrastructure/in/consumers/usuarios.consumer';
import { AlquileresController } from './infrastructure/in/controllers/alquileres.controller';
import { AlquilerEntity } from './infrastructure/out/persistence/alquiler.entity';
import { CuentaUsuarioEntity } from './infrastructure/out/persistence/cuenta-usuario.entity';
import { LimitesUsoEntity } from './infrastructure/out/persistence/limites-uso.entity';
import { TypeOrmAlquilerRepository } from './infrastructure/out/persistence/typeorm-alquiler.repository';
import { TypeOrmCuentaUsuarioRepository } from './infrastructure/out/persistence/typeorm-cuenta-usuario.repository';
import { TypeOrmLimitesUsoRepository } from './infrastructure/out/persistence/typeorm-limites-uso.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([AlquilerEntity, CuentaUsuarioEntity, LimitesUsoEntity]),
    AutenticacionModule,
  ],
  controllers: [AlquileresController, FlotaConsumer, UsuariosConsumer],
  providers: [
    SolicitarAlquilerUseCase,
    ConfirmarAlquilerUseCase,
    RechazarAlquilerUseCase,
    ObtenerAlquilerUseCase,
    GuardarLimitesUsoUseCase,
    { provide: AlquilerRepository, useClass: TypeOrmAlquilerRepository },
    { provide: CuentaUsuarioRepository, useClass: TypeOrmCuentaUsuarioRepository },
    { provide: LimitesUsoRepository, useClass: TypeOrmLimitesUsoRepository },
    { provide: Reloj, useClass: RelojSistema },
  ],
})
export class AlquileresModule {}
