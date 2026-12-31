import { JwtAuthGuard, Rol, Roles, RolesGuard, UsuarioActual, UsuarioAutenticado } from '@app/auth';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpException,
  HttpStatus,
  NotFoundException,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { GestorNoEncontradoError } from '../../../../gestores/domain/errors/gestor.errors';
import {
  AltaOperarioUseCase,
  ErrorAltaOperario,
  OperarioCreado,
} from '../../../application/use-cases/alta-operario.use-case';
import {
  GestorNoActivoError,
  OperarioYaRegistradoError,
} from '../../../domain/errors/operario.errors';
import { AltaOperarioDto } from '../dto/alta-operario.dto';

const aExcepcionHttp = (error: ErrorAltaOperario): HttpException => {
  if (error instanceof GestorNoEncontradoError) {
    return new NotFoundException(error.message);
  }
  if (error instanceof GestorNoActivoError || error instanceof OperarioYaRegistradoError) {
    return new ConflictException(error.message);
  }
  return new BadRequestException(error.message);
};

@Controller('operarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.GESTOR)
export class OperariosController {
  constructor(private readonly altaOperario: AltaOperarioUseCase) {}

  /** El operario queda asociado al gestor del token. */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async alta(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Body() dto: AltaOperarioDto,
  ): Promise<OperarioCreado> {
    const gestorId = usuario?.gestorId;
    if (!gestorId || !isUUID(gestorId)) {
      throw new ForbiddenException('El token no está asociado a ningún gestor');
    }

    const resultado = await this.altaOperario.ejecutar({ ...dto, gestorId });
    if (resultado.isLeft()) {
      throw aExcepcionHttp(resultado.value);
    }
    return resultado.value;
  }
}
