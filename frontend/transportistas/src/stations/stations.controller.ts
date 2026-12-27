import { Controller, Get, HttpStatus, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '../common/guards/auth.guard';
import { StationsService } from './stations.service';

@Controller('estaciones')
@UseGuards(AuthGuard)
export class StationsController {
  constructor(private readonly stationsService: StationsService) {}

  @Get()
  async index(@Req() req: Request, @Res() res: Response): Promise<void> {
    const transportistaId = req.session.transportistaId;

    const result = await this.stationsService.list(transportistaId!);

    if (result.isLeft()) {
      const error = result.value;

      const status =
        error.tipo === 'CICLOHUB_NO_DISPONIBLE' || error.tipo === 'SERVIDOR_DATOS_NO_DISPONIBLE'
          ? HttpStatus.SERVICE_UNAVAILABLE
          : HttpStatus.BAD_GATEWAY;

      return res.status(status).render('stations/index', {
        title: 'Estaciones',
        nav: 'estaciones',
        stations: [],
        subscribedCount: null,
        error: error.mensaje,
      });
    }

    return res.render('stations/index', {
      title: 'Estaciones',
      nav: 'estaciones',
      ...result.value,
      error: null,
    });
  }
}
