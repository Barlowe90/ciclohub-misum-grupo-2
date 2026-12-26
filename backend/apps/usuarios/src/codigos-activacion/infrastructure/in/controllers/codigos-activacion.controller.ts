import {
  ConflictException,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  HttpException,
  NotFoundException,
  Post,
  UseGuards,
  BadRequestException,
  BadGatewayException,
  Body,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { Roles } from '../../../../shared/infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { UsuarioActual } from '../../../../shared/infrastructure/auth/usuario-actual.decorator';
import {
  Rol,
  UsuarioAutenticado,
} from '../../../../shared/infrastructure/auth/usuario-autenticado';
import {
  GenerarCodigoActivacionUseCase,
  ErrorGenerarCodigo,
} from '../../../application/use-cases/generar-codigo-activacion.use-case';
import {
  GestorNoEncontradoError,
  EnvioCodigoFallidoError,
} from '../../../domain/errors/codigo-activacion.errors';
import { EmailInvalidoError } from '../../../../shared/domain/errors/email-invalido.error';

const aExcepcionHttp = (error: ErrorGenerarCodigo): HttpException => {
  if (error instanceof EmailInvalidoError) {
    return new BadRequestException(error.message);
  }
  if (error instanceof GestorNoEncontradoError) {
    return new NotFoundException(error.message);
  }
  if (error instanceof EnvioCodigoFallidoError) {
    return new BadGatewayException(error.message);
  }
  return new ConflictException(error.message);
};

interface GenerarCodigoRequest {
  email?: unknown;
}

export interface CodigoActivacionResponse {
  id: string;
  codigo: string;
  validoHasta: string;
}

@Controller('codigos-activacion')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CodigosActivacionController {
  constructor(private readonly generarCodigo: GenerarCodigoActivacionUseCase) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(Rol.GESTOR)
  async generar(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Body() body: GenerarCodigoRequest | undefined,
  ): Promise<CodigoActivacionResponse> {
    const gestorId = usuario?.gestorId;
    if (!gestorId) {
      throw new ForbiddenException('El token no está asociado a ningún gestor');
    }
    const email = body?.email;
    if (typeof email !== 'string') {
      throw new BadRequestException('El email del usuario es obligatorio');
    }
    const resultado = await this.generarCodigo.ejecutar({ gestorId, email });
    if (resultado.isLeft()) {
      throw aExcepcionHttp(resultado.value);
    }
    const { id, codigo, validoHasta } = resultado.value;
    return { id, codigo, validoHasta: validoHasta.toISOString() };
  }
}
