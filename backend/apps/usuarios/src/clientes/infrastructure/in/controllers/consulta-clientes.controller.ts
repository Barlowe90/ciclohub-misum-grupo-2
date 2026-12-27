import {
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpException,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { GestorNoEncontradoError } from '../../../../gestores/domain/errors/gestor.errors';
import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { Roles } from '../../../../shared/infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { UsuarioActual } from '../../../../shared/infrastructure/auth/usuario-actual.decorator';
import {
  Rol,
  UsuarioAutenticado,
} from '../../../../shared/infrastructure/auth/usuario-autenticado';
import { InformacionCliente } from '../../../application/ports/consulta-clientes.port';
import {
  ConsultarClienteUseCase,
  ErrorConsultarCliente,
} from '../../../application/use-cases/consultar-cliente.use-case';
import { ListarClientesUseCase } from '../../../application/use-cases/listar-clientes.use-case';
import { ClienteNoEncontradoError } from '../../../domain/errors/cliente.errors';
import { ListarClientesDto } from '../dto/listar-clientes.dto';

const gestorDelToken = (usuario: UsuarioAutenticado | undefined): string => {
  if (!usuario?.gestorId) {
    throw new ForbiddenException('El token no está asociado a ningún gestor');
  }
  return usuario.gestorId;
};

const aExcepcionHttp = (error: ErrorConsultarCliente): HttpException => {
  if (error instanceof GestorNoEncontradoError || error instanceof ClienteNoEncontradoError) {
    return new NotFoundException(error.message);
  }
  return new ConflictException(error.message);
};

export interface ClienteResponse extends Omit<InformacionCliente, 'fechaAlta' | 'fechaBaja'> {
  fechaAlta: string;
  fechaBaja: string | null;
}

const aRespuesta = (cliente: InformacionCliente): ClienteResponse => ({
  ...cliente,
  fechaAlta: cliente.fechaAlta.toISOString(),
  fechaBaja: cliente.fechaBaja?.toISOString() ?? null,
});

/** Consulta de los usuarios de un gestor. El gestor sale siempre del token. */
@Controller('clientes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.GESTOR)
export class ConsultaClientesController {
  constructor(
    private readonly listarClientes: ListarClientesUseCase,
    private readonly consultarCliente: ConsultarClienteUseCase,
  ) {}

  @Get()
  async listar(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Query(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
    dto: ListarClientesDto,
  ): Promise<ClienteResponse[]> {
    const resultado = await this.listarClientes.ejecutar({
      gestorId: gestorDelToken(usuario),
      busqueda: dto.busqueda,
    });
    if (resultado.isLeft()) {
      throw aExcepcionHttp(resultado.value);
    }
    return resultado.value.map(aRespuesta);
  }

  @Get(':id')
  async consultar(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Param('id', ParseUUIDPipe) clienteId: string,
  ): Promise<ClienteResponse> {
    const resultado = await this.consultarCliente.ejecutar({
      gestorId: gestorDelToken(usuario),
      clienteId,
    });
    if (resultado.isLeft()) {
      throw aExcepcionHttp(resultado.value);
    }
    return aRespuesta(resultado.value);
  }
}
