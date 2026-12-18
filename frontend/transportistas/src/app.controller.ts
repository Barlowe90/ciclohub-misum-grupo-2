import { Controller, Get, Render } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  @Render('home')
  getHome() {
    return { title: 'Inicio' };
  }

  @Get('health')
  health(): { status: string } {
    return { status: 'UP' };
  }
}
