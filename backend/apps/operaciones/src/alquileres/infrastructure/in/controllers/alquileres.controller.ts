import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { Roles } from '../../../../shared/infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { UsuarioActual } from '../../../../shared/infrastructure/auth/usuario-actual.decorator';
import {
  Rol,
  UsuarioAutenticado,
} from '../../../../shared/infrastructure/auth/usuario-autenticado';
import { ObtenerAlquilerUseCase } from '../../../application/use-cases/obtener-alquiler.use-case';
import { SolicitarAlquilerUseCase } from '../../../application/use-cases/solicitar-alquiler.use-case';
import { UsuarioBloqueadoError } from '../../../domain/errors/alquiler.errors';
import { AlquilerResponseDto } from '../dto/alquiler.response.dto';
import { SolicitarAlquilerDto } from '../dto/solicitar-alquiler.dto';

@Controller('alquileres')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.CLIENTE)
export class AlquileresController {
  constructor(
    private readonly solicitarAlquiler: SolicitarAlquilerUseCase,
    private readonly obtenerAlquiler: ObtenerAlquilerUseCase,
  ) {}

  /** Responde 202 porque flota todavía tiene que entregar la bicicleta. */
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async solicitar(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Body() dto: SolicitarAlquilerDto,
  ): Promise<AlquilerResponseDto> {
    if (!usuario?.gestorId || !isUUID(usuario.sub) || !isUUID(usuario.gestorId)) {
      throw new ForbiddenException('El token no está asociado a ningún cliente');
    }

    const resultado = await this.solicitarAlquiler.ejecutar({
      usuarioId: usuario.sub,
      gestorId: usuario.gestorId,
      bicicletaId: dto.bicicletaId,
    });

    if (resultado.isRight()) {
      return AlquilerResponseDto.desde(resultado.value);
    }
    if (resultado.value instanceof UsuarioBloqueadoError) {
      throw new ForbiddenException(resultado.value.message);
    }
    throw new ConflictException(resultado.value.message);
  }

  @Get(':id')
  async obtener(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AlquilerResponseDto> {
    const resultado = await this.obtenerAlquiler.ejecutar(id, usuario?.sub ?? '');

    if (resultado.isLeft()) {
      throw new NotFoundException(resultado.value.message);
    }
    return AlquilerResponseDto.desde(resultado.value);
  }
}
