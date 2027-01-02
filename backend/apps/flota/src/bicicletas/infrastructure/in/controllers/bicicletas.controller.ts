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
  Param,
  ParseUUIDPipe,
  Patch,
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
  BicicletaNoAncladaError,
  BicicletaYaAncladaError,
  EstacionNoEncontradaError,
  EstacionSinAnclajesLibresError,
} from '../../../../estaciones/domain/errors/estacion.errors';

import { JwtAuthGuard, Rol, Roles, RolesGuard, UsuarioActual, UsuarioAutenticado } from '@app/auth';

import {
  BicicletaCreada,
  ErrorAltaBicicleta,
  RegistrarBicicletaUseCase,
} from '../../../application/use-cases/registrar-bicicleta.use-case';

import {
  BicicletaNoEncontradaError,
  CodigoBicicletaDuplicadoError,
  MotivoBajaDemasiadoLargoError,
} from '../../../domain/errors/bicicleta.errors';
import { RegistrarBicicletaDto } from '../dto/registrar-bicicleta.dto';
import {
  BajaBicicletaResultado,
  BajaBicicletaUseCase,
  ErrorBajaBicicleta,
} from '../../../application/use-cases/baja-bicicleta.use-case';
import { BajaBicicletaDto } from '../dto/baja-bicileta.dto';

@Controller('bicicletas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BicicletasController {
  constructor(
    private readonly registrarBicicleta: RegistrarBicicletaUseCase,
    private readonly bajaBicicleta: BajaBicicletaUseCase,
  ) {}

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

  @Patch(':bicicletaId/baja')
  @HttpCode(HttpStatus.OK)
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
  async baja(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Param('bicicletaId', ParseUUIDPipe) bicicletaId: string,
    @Body() dto: BajaBicicletaDto,
  ): Promise<BajaBicicletaResultado> {
    const gestorId = usuario?.gestorId;

    if (!gestorId || !isUUID(gestorId)) {
      throw new ForbiddenException('El token no está asociado a ningún gestor');
    }

    const resultado = await this.bajaBicicleta.ejecutar({
      bicicletaId,
      gestorId,
      motivo: dto.motivo,
    });

    if (resultado.isRight()) {
      return resultado.value;
    }

    return this.lanzarErrorBajaHttp(resultado.value);
  }

  private lanzarErrorBajaHttp(error: ErrorBajaBicicleta): never {
    if (error instanceof BicicletaNoEncontradaError) {
      throw new NotFoundException('Bicicleta no encontrada');
    }

    if (
      error instanceof TransicionInvalidaError ||
      error instanceof BicicletaNoAncladaError ||
      error instanceof EstacionNoEncontradaError
    ) {
      throw new ConflictException('No se puede dar de baja la bicicleta en su estado actual');
    }

    if (error instanceof DatoObligatorioError || error instanceof MotivoBajaDemasiadoLargoError) {
      throw new BadRequestException(error.message);
    }

    throw new InternalServerErrorException('No se ha podido dar de baja la bicicleta');
  }
}
