import { Body, Controller, Headers, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { FlotaClient } from './flota.client';

@Controller()
export class FlotaController {
  constructor(private readonly flotaClient: FlotaClient) {}

  @Post('estaciones')
  async registrarEstacion(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.flotaClient.post('/estaciones', body, authorization);

    response.status(resultado.status);
    return resultado.body;
  }

  @Post('bicicletas')
  async registrarBicicleta(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const resultado = await this.flotaClient.post('/bicicletas', body, authorization);

    response.status(resultado.status);
    return resultado.body;
  }
}
