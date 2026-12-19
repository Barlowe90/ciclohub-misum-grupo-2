import {
  ConflictException,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { Roles } from '../../../../shared/infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { UsuarioActual } from '../../../../shared/infrastructure/auth/usuario-actual.decorator';
import {
  Rol,
  UsuarioAutenticado,
} from '../../../../shared/infrastructure/auth/usuario-autenticado';
import { GenerarCodigoActivacionUseCase } from '../../../application/use-cases/generar-codigo-activacion.use-case';
import {
  GestorNoActivoError,
  GestorNoEncontradoError,
} from '../../../domain/errors/codigo-activacion.errors';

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
  ): Promise<CodigoActivacionResponse> {
    const gestorId = usuario?.gestorId;
    if (!gestorId) {
      throw new ForbiddenException('El token no está asociado a ningún gestor');
    }

    try {
      const generado = await this.generarCodigo.ejecutar({ gestorId });
      return {
        id: generado.id,
        codigo: generado.codigo,
        validoHasta: generado.validoHasta.toISOString(),
      };
    } catch (error) {
      if (error instanceof GestorNoActivoError) {
        throw new ConflictException(error.message);
      }
      if (error instanceof GestorNoEncontradoError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }
}
