import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { DatoObligatorioError, TransicionInvalidaError } from '@app/shared-kernel';

import { isUUID } from 'class-validator';

import {
  GestorNoActivoError,
  GestorNoEncontradoError,
  LimiteBicicletasSuperadoError,
} from '../../../../gestores/domain/errors/gestor-flota.errors';

import {
  AnclajeOcupadoError,
  BicicletaYaAncladaError,
  EstacionNoEncontradaError,
  EstacionSinAnclajesLibresError,
} from '../../../../estaciones/domain/errors/estacion.errors';

import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { Roles } from '../../../../shared/infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { UsuarioActual } from '../../../../shared/infrastructure/auth/usuario-actual.decorator';

import {
  Rol,
  UsuarioAutenticado,
} from '../../../../shared/infrastructure/auth/usuario-autenticado';

import {
  BicicletaCreada,
  ErrorAltaBicicleta,
  RegistrarBicicletaUseCase,
} from '../../../application/use-cases/registrar-bicicleta.use-case';

import { CodigoBicicletaDuplicadoError } from '../../../domain/errors/bicicleta.errors';
import { RegistrarBicicletaDto } from '../dto/registrar-bicicleta.dto';

@Controller('bicicletas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BicicletasController {
  constructor(private readonly registrarBicicleta: RegistrarBicicletaUseCase) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(Rol.GESTOR)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      validationError: {
        target: false,
        value: false,
      },
    }),
  )
  async registrar(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Body() dto: RegistrarBicicletaDto,
  ): Promise<BicicletaCreada> {
    const gestorId = usuario?.gestorId;

    if (!gestorId || !isUUID(gestorId)) {
      throw new ForbiddenException('El token no está asociado a ningún gestor');
    }

    const resultado = await this.registrarBicicleta.ejecutar({
      ...dto,
      gestorId,
    });

    if (resultado.isRight()) {
      return resultado.value;
    }

    return this.lanzarErrorHttp(resultado.value);
  }

  private lanzarErrorHttp(error: ErrorAltaBicicleta): never {
    if (error instanceof GestorNoEncontradoError) {
      throw new NotFoundException('Gestor no encontrado');
    }

    if (error instanceof EstacionNoEncontradaError) {
      throw new NotFoundException('Estación no encontrada');
    }

    if (error instanceof GestorNoActivoError) {
      throw new ConflictException('El gestor no está activo');
    }

    if (error instanceof CodigoBicicletaDuplicadoError) {
      throw new ConflictException('El código de bicicleta ya está registrado');
    }

    if (error instanceof LimiteBicicletasSuperadoError) {
      throw new ConflictException('Se ha alcanzado el límite de bicicletas del plan contratado');
    }

    if (error instanceof EstacionSinAnclajesLibresError) {
      throw new ConflictException('La estación no tiene anclajes disponibles');
    }

    if (
      error instanceof AnclajeOcupadoError ||
      error instanceof BicicletaYaAncladaError ||
      error instanceof TransicionInvalidaError
    ) {
      throw new ConflictException('No se puede asignar la bicicleta a la estación');
    }

    if (error instanceof DatoObligatorioError) {
      throw new BadRequestException('Faltan datos obligatorios');
    }

    throw new InternalServerErrorException('No se ha podido registrar la bicicleta');
  }
}
