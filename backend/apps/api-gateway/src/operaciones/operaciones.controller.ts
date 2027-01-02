import { Body, Controller, Get, Headers, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { OperacionesClient } from './operaciones.client';

@Controller()
export class OperacionesController {
  constructor(private readonly operacionesClient: OperacionesClient) {}

  @Post('alquileres')
  async solicitarAlquiler(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.operacionesClient.post('/alquileres', body, authorization);

    response.status(resultado.status);
    return resultado.body;
  }

  @Get('alquileres/:id')
  async consultarAlquiler(
    @Param('id') id: string,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.operacionesClient.get(
      `/alquileres/${encodeURIComponent(id)}`,
      authorization,
    );

    response.status(resultado.status);
    return resultado.body;
  }
}
