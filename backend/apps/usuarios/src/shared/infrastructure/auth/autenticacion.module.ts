import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TokenEmisor } from '../../application/ports/token-emisor.port';
import { JwtTokenEmisor } from '../security/jwt-token-emisor';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

const DURACION_TOKEN_SEGUNDOS = 3600;

/** Emisión y verificación de los tokens de acceso. */
@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        signOptions: {
          expiresIn: Number(process.env.JWT_EXPIRES_IN_SECONDS ?? DURACION_TOKEN_SEGUNDOS),
        },
      }),
    }),
  ],
  providers: [JwtAuthGuard, RolesGuard, { provide: TokenEmisor, useClass: JwtTokenEmisor }],
  exports: [JwtModule, JwtAuthGuard, RolesGuard, TokenEmisor],
})
export class AutenticacionModule {}
