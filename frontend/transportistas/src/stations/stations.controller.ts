import {
  Controller,
  Get,
  HttpStatus,
  Req,
  Res,
  UseGuards,
  Post,
  Param,
  Delete,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '../common/guards/auth.guard';
import { HTTP_STATUS } from './stations.errors';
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

      return res.status(HTTP_STATUS[error.tipo]).render('stations/index', {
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

  @Get(':id')
  async detail(
    @Param('id') stationId: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const view = { title: 'Detalle de la estación', nav: 'estaciones' };
    const result = await this.stationsService.detail(req.session.transportistaId!, stationId);
    if (result.isLeft()) {
      const error = result.value;
      return res
        .status(HTTP_STATUS[error.tipo])
        .render('stations/detail', { ...view, error: error.mensaje });
    }
    return res.render('stations/detail', {
      ...view,
      title: result.value.station.nombre,
      ...result.value,
    });
  }

  @Post(':id/inscripcion')
  async subscribe(
    @Param('id') stationId: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.stationsService.subscribe(req.session.transportistaId!, stationId);

    if (result.isLeft()) {
      const statusCode = HTTP_STATUS[result.value.tipo];
      res.status(statusCode).json({ statusCode, message: result.value.mensaje });
      return;
    }

    res.status(HttpStatus.CREATED).json(result.value);
  }

  @Delete(':id/inscripcion')
  async unsubscribe(
    @Param('id') stationId: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.stationsService.unsubscribe(req.session.transportistaId!, stationId);

    if (result.isLeft()) {
      const statusCode = HTTP_STATUS[result.value.tipo];
      res.status(statusCode).json({ statusCode, message: result.value.mensaje });
      return;
    }

    res.sendStatus(HttpStatus.NO_CONTENT);
  }
}
