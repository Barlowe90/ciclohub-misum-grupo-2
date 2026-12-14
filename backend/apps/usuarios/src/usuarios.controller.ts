import { Controller, Get } from '@nestjs/common';

@Controller()
export class UsuariosController {
  @Get('health')
  health(): { status: string } {
    return { status: 'UP' };
  }
}
