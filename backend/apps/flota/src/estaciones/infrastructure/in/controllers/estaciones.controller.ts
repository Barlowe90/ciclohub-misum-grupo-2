import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import {
  GestorNoActivoError,
  GestorNoEncontradoError,
  LimiteEstacionesSuperadoError,
} from '../../../../gestores/domain/errors/gestor-flota.errors';
import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { Roles } from '../../../../shared/infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { UsuarioActual } from '../../../../shared/infrastructure/auth/usuario-actual.decorator';
import {
  Rol,
  UsuarioAutenticado,
} from '../../../../shared/infrastructure/auth/usuario-autenticado';
import {
  EstacionCreada,
  RegistrarEstacionUseCase,
} from '../../../application/use-cases/registrar-estacion.use-case';
import { RegistrarEstacionDto } from '../dto/registrar-estacion.dto';

@Controller('estaciones')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EstacionesController {
  constructor(private readonly registrarEstacion: RegistrarEstacionUseCase) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(Rol.GESTOR)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async registrar(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Body() dto: RegistrarEstacionDto,
  ): Promise<EstacionCreada> {
    /** El gestor sale siempre del token, nunca de los datos enviados. */
    const gestorId = usuario?.gestorId;
    if (!gestorId || !isUUID(gestorId)) {
      throw new ForbiddenException('El token no está asociado a ningún gestor');
    }

    const resultado = await this.registrarEstacion.ejecutar({ ...dto, gestorId });
    if (resultado.isRight()) {
      return resultado.value;
    }

    const error = resultado.value;
    if (error instanceof GestorNoEncontradoError) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof GestorNoActivoError || error instanceof LimiteEstacionesSuperadoError) {
      throw new ConflictException(error.message);
    }

    throw new BadRequestException(error.message);
  }
}
