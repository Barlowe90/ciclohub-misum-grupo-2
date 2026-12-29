import { JwtAuthGuard, Rol, Roles, RolesGuard } from '@app/auth';
import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ConsultarGestorUseCase,
  GestorConsultado,
} from '../../../application/use-cases/consultar-gestor.use-case';
import { ListarGestoresUseCase } from '../../../application/use-cases/listar-gestores.use-case';

@Controller('gestores')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
export class ConsultarGestoresController {
  constructor(
    private readonly listarGestores: ListarGestoresUseCase,
    private readonly consultarGestor: ConsultarGestorUseCase,
  ) {}

  @Get()
  listar(): Promise<GestorConsultado[]> {
    return this.listarGestores.ejecutar();
  }

  @Get(':id')
  async consultar(@Param('id', ParseUUIDPipe) id: string): Promise<GestorConsultado> {
    const resultado = await this.consultarGestor.ejecutar(id);
    if (resultado.isLeft()) {
      throw new NotFoundException(resultado.value.message);
    }
    return resultado.value;
  }
}
