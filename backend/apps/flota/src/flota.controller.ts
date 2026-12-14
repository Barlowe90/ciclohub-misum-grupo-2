import { Controller, Get } from '@nestjs/common';

@Controller()
export class FlotaController {
  @Get('health')
  health(): { status: string } {
    return { status: 'UP' };
  }
}
