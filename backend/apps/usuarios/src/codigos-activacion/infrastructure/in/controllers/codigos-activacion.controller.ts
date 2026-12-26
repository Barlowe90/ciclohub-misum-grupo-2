import {
  BadGatewayException,
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  NotFoundException,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { EmailInvalidoError } from '../../../../shared/domain/errors/email-invalido.error';
import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { Roles } from '../../../../shared/infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { UsuarioActual } from '../../../../shared/infrastructure/auth/usuario-actual.decorator';
import {
  Rol,
  UsuarioAutenticado,
} from '../../../../shared/infrastructure/auth/usuario-autenticado';
import {
  ErrorGenerarCodigo,
  GenerarCodigoActivacionUseCase,
} from '../../../application/use-cases/generar-codigo-activacion.use-case';
import {
  ErrorListarCodigos,
  ListarCodigosPendientesUseCase,
} from '../../../application/use-cases/listar-codigos-pendientes.use-case';
import {
  EnvioCodigoFallidoError,
  GestorNoEncontradoError,
} from '../../../domain/errors/codigo-activacion.errors';
import { GenerarCodigoDto } from '../dto/generar-codigo.dto';

const gestorDelToken = (usuario: UsuarioAutenticado | undefined): string => {
  if (!usuario?.gestorId) {
    throw new ForbiddenException('El token no está asociado a ningún gestor');
  }
  return usuario.gestorId;
};

const aExcepcionHttp = (error: ErrorGenerarCodigo | ErrorListarCodigos): HttpException => {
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

export interface CodigoActivacionResponse {
  id: string;
  codigo: string;
  validoHasta: string;
}

export interface CodigoPendienteResponse {
  id: string;
  email: string;
  validoHasta: string;
}

@Controller('codigos-activacion')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.GESTOR)
export class CodigosActivacionController {
  constructor(
    private readonly generarCodigo: GenerarCodigoActivacionUseCase,
    private readonly listarPendientes: ListarCodigosPendientesUseCase,
  ) {}

  /** Genera un código y lo envía por correo al usuario autorizado por el gestor. */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async generar(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Body() dto: GenerarCodigoDto,
  ): Promise<CodigoActivacionResponse> {
    const resultado = await this.generarCodigo.ejecutar({
      gestorId: gestorDelToken(usuario),
      email: dto.email,
    });
    if (resultado.isLeft()) {
      throw aExcepcionHttp(resultado.value);
    }
    const { id, codigo, validoHasta } = resultado.value;
    return { id, codigo, validoHasta: validoHasta.toISOString() };
  }

  @Get()
  async listar(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
  ): Promise<CodigoPendienteResponse[]> {
    const resultado = await this.listarPendientes.ejecutar(gestorDelToken(usuario));
    if (resultado.isLeft()) {
      throw aExcepcionHttp(resultado.value);
    }
    return resultado.value.map(({ id, email, validoHasta }) => ({
      id,
      email,
      validoHasta: validoHasta.toISOString(),
    }));
  }
}
