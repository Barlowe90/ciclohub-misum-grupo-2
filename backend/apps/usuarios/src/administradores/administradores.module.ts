import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PasswordHasher } from '../shared/application/ports/password-hasher.port';
import { ScryptPasswordHasher } from '../shared/infrastructure/security/scrypt-password-hasher';
import { TokenEmisor } from './application/ports/token-emisor.port';
import { IniciarSesionAdministradorUseCase } from './application/use-cases/iniciar-sesion-administrador.use-case';
import { AdministradorRepository } from './domain/repositories/administrador.repository';
import { AdministradoresController } from './infrastructure/in/controllers/administradores.controller';
import { AdministradorEntity } from './infrastructure/out/persistence/administrador.entity';
import { TypeOrmAdministradorRepository } from './infrastructure/out/persistence/typeorm-administrador.repository';
import { JwtTokenEmisor } from './infrastructure/out/security/jwt-token-emisor';
import { AdministradorSeeder } from './infrastructure/out/persistence/administrador.seeder';

const DURACION_TOKEN_SEGUNDOS = 3600;

@Module({
  imports: [
    TypeOrmModule.forFeature([AdministradorEntity]),
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        signOptions: {
          expiresIn: Number(process.env.JWT_EXPIRES_IN_SECONDS ?? DURACION_TOKEN_SEGUNDOS),
        },
      }),
    }),
  ],
  controllers: [AdministradoresController],
  providers: [
    AdministradorSeeder,
    IniciarSesionAdministradorUseCase,
    { provide: AdministradorRepository, useClass: TypeOrmAdministradorRepository },
    { provide: PasswordHasher, useClass: ScryptPasswordHasher },
    { provide: TokenEmisor, useClass: JwtTokenEmisor },
  ],
})
export class AdministradoresModule {}
