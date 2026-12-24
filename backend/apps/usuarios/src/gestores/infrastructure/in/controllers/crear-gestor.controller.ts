import { DomainError } from '@app/shared-kernel';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { Roles } from '../../../../shared/infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { Rol } from '../../../../shared/infrastructure/auth/usuario-autenticado';
import {
  CrearGestorUseCase,
  GestorCreado,
} from '../../../application/use-cases/crear-gestor.use-case';
import { GestorYaRegistradoError } from '../../../domain/errors/gestor.errors';
import { CrearGestorDto } from '../dto/crear-gestor.dto';

@Controller('gestores')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
export class CrearGestorController {
  constructor(private readonly crearGestor: CrearGestorUseCase) {}

  @Post()
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async crear(@Body() dto: CrearGestorDto): Promise<GestorCreado> {
    try {
      return await this.crearGestor.ejecutar(dto);
    } catch (error) {
      if (error instanceof GestorYaRegistradoError) {
        throw new ConflictException(error.message);
      }
      if (error instanceof DomainError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}
