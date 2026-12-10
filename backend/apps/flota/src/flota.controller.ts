import { Controller, Get } from '@nestjs/common';
import { FlotaService } from './flota.service';

@Controller()
export class FlotaController {
  constructor(private readonly flotaService: FlotaService) {}

  @Get()
  getHello(): string {
    return this.flotaService.getHello();
  }
}
