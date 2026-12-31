import { Body, Controller, Headers, Post, Res, Get, Param, Patch } from '@nestjs/common';
import type { Response } from 'express';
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

  @Get('gestores')
  async listarGestores(
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.get('/gestores', authorization);

    response.status(resultado.status);
    return resultado.body;
  }

  @Get('gestores/:id')
  async consultarGestor(
    @Param('id') id: string,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.get(
      `/gestores/${encodeURIComponent(id)}`,
      authorization,
    );

    response.status(resultado.status);
    return resultado.body;
  }

  @Patch('gestores/baja')
  async bajaGestor(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.patch('/gestores/baja', body, authorization);

    response.status(resultado.status);
    return resultado.body;
  }

  @Post('operarios')
  async altaOperario(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.post('/operarios', body, authorization);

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

  @Patch('clientes/baja')
  async bajaUsuario(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.usuariosClient.patch('/clientes/baja', body, authorization);

    response.status(resultado.status);
    return resultado.body;
  }
}
