import {
  Body,
  Controller,
  Headers,
  Post,
  Res,
  Get,
  Param,
  ParseUUIDPipe,
  Req,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { UsuariosClient } from './usuarios.client';

@Controller()
export class UsuariosController {
  constructor(private readonly usuariosClient: UsuariosClient) {}

  @Post('administradores/login')
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.post('/administradores/login', body);

    response.status(resultado.status);
    return resultado.body;
  }

  @Post('clientes/registro')
  async registrarCliente(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.post('/clientes/registro', body);

    response.status(resultado.status);
    return resultado.body;
  }

  @Post('clientes/login')
  async loginCliente(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.post('/clientes/login', body);

    response.status(resultado.status);
    return resultado.body;
  }

  /** Reenvía los parámetros de búsqueda tal cual: los valida el microservicio. */
  @Get('clientes')
  async listarClientes(
    @Req() request: Request,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const [, parametros = ''] = request.url.split(/\?(.*)/s);
    const resultado = await this.usuariosClient.get(`/clientes?${parametros}`, authorization);

    response.status(resultado.status);
    return resultado.body;
  }

  /** El id se valida aquí porque forma parte de la ruta que se reenvía. */
  @Get('clientes/:id')
  async consultarCliente(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.get(`/clientes/${id}`, authorization);

    response.status(resultado.status);
    return resultado.body;
  }

  @Post('gestores')
  async crearGestor(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.post('/gestores', body, authorization);

    response.status(resultado.status);
    return resultado.body;
  }

  @Post('gestores/activar')
  async activarGestor(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.post('/gestores/activar', body, authorization);

    response.status(resultado.status);
    return resultado.body;
  }

  @Post('codigos-activacion')
  async generarCodigo(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.post('/codigos-activacion', body, authorization);

    response.status(resultado.status);
    return resultado.body;
  }

  @Get('codigos-activacion')
  async listarCodigosPendientes(
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.get('/codigos-activacion', authorization);

    response.status(resultado.status);
    return resultado.body;
  }
}
