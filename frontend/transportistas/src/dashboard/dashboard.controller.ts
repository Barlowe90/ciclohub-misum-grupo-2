import { Controller, Get, Render, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../common/guards/auth.guard';

@Controller('panel')
@UseGuards(AuthGuard)
export class DashboardController {
  @Get()
  @Render('dashboard/index')
  index() {
    // userName llega desde res.locals (middleware de sesión en app.setup.ts).
    return { title: 'Mis estaciones', nav: 'panel' };
  }
}
