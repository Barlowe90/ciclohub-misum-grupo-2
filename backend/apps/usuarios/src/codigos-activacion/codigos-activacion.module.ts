import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GestoresModule } from '../gestores/gestores.module';
import { Reloj } from '../shared/application/ports/reloj.port';
import { AutenticacionModule } from '../shared/infrastructure/auth/autenticacion.module';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { GeneradorCodigo } from './application/ports/generador-codigo.port';
import { HashCodigo } from './application/ports/hash-codigo.port';
import { GenerarCodigoActivacionUseCase } from './application/use-cases/generar-codigo-activacion.use-case';
import { CodigoActivacionRepository } from './domain/repositories/codigo-activacion.repository';
import { CodigosActivacionController } from './infrastructure/in/controllers/codigos-activacion.controller';
import { CodigoActivacionEntity } from './infrastructure/out/persistence/codigo-activacion.entity';
import { TypeOrmCodigoActivacionRepository } from './infrastructure/out/persistence/typeorm-codigo-activacion.repository';
import { CryptoGeneradorCodigo } from './infrastructure/out/security/crypto-generador-codigo';
import { Sha256HashCodigo } from './infrastructure/out/security/sha256-hash-codigo';
import { Resend } from 'resend';
import { NotificadorCodigo } from './application/ports/notificador-codigo.port';
import { ResendNotificadorCodigo } from './infrastructure/out/email/resend-notificador-codigo';
import { ListarCodigosPendientesUseCase } from './application/use-cases/listar-codigos-pendientes.use-case';

@Module({
  imports: [
    TypeOrmModule.forFeature([CodigoActivacionEntity]),
    GestoresModule,
    AutenticacionModule,
  ],
  controllers: [CodigosActivacionController],
  providers: [
    GenerarCodigoActivacionUseCase,
    ListarCodigosPendientesUseCase,
    { provide: CodigoActivacionRepository, useClass: TypeOrmCodigoActivacionRepository },
    { provide: GeneradorCodigo, useClass: CryptoGeneradorCodigo },
    { provide: HashCodigo, useClass: Sha256HashCodigo },
    {
      provide: NotificadorCodigo,
      useFactory: () =>
        new ResendNotificadorCodigo(
          new Resend(() => process.env.RESEND_API_KEY ?? ''),
          process.env.EMAIL_REMITENTE || 'CicloHub <onboarding@resend.dev>',
        ),
    },
    { provide: Reloj, useClass: RelojSistema },
  ],
  exports: [CodigoActivacionRepository, HashCodigo],
})
export class CodigosActivacionModule {}
