import { Controller, Get } from '@nestjs/common';
import { OperacionesService } from './operaciones.service';

@Controller()
export class OperacionesController {
  constructor(private readonly operacionesService: OperacionesService) {}

  @Get()
  getHello(): string {
    return this.operacionesService.getHello();
  }
}
