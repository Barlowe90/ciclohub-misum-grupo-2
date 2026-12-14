import { Controller, Get } from '@nestjs/common';

@Controller()
export class OperacionesController {
  @Get('health')
  health(): { status: string } {
    return { status: 'UP' };
  }
}
