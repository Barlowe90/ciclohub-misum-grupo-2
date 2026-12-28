import { Controller, Get, UseGuards, Req, Res } from '@nestjs/common';
import { AuthGuard } from '../common/guards/auth.guard';
import { HTTP_STATUS } from '../stations/stations.errors';
import { StationsService } from '../stations/stations.service';
import type { Request, Response } from 'express';

@Controller('panel')
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(private readonly stationsService: StationsService) {}

  @Get()
  async index(@Req() req: Request, @Res() res: Response): Promise<void> {
    // userName llega desde res.locals (middleware de sesión en app.setup.ts).
    const view = { title: 'Mis estaciones', nav: 'panel' };
    const result = await this.stationsService.list(req.session.transportistaId!);

    if (result.isLeft()) {
      const error = result.value;
      return res
        .status(HTTP_STATUS[error.tipo])
        .render('dashboard/index', { ...view, error: error.mensaje });
    }

    const stations = result.value.stations.filter((station) => station.subscribed);
    return res.render('dashboard/index', { ...view, stations });
  }
}
