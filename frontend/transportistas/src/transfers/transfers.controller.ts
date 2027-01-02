import { Controller, HttpStatus, Param, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '../common/guards/auth.guard';
import { HTTP_STATUS } from './transfers.errors';
import { TransfersService } from './transfers.service';

/** Endpoints JSON usados por public/js/station-detail.js */
@Controller('estaciones/:id/bicicletas/:bicycleId')
@UseGuards(AuthGuard)
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Post('recogida')
  async collect(
    @Param('id') stationId: string,
    @Param('bicycleId') bicycleId: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.transfersService.collect(
      req.session.transportistaId!,
      stationId,
      bicycleId,
    );

    if (result.isLeft()) {
      const statusCode = HTTP_STATUS[result.value.tipo];
      res.status(statusCode).json({ statusCode, message: result.value.mensaje });
      return;
    }

    res.status(HttpStatus.CREATED).json(result.value);
  }
}
