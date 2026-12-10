import { Injectable } from '@nestjs/common';

@Injectable()
export class FlotaService {
  getHello(): string {
    return 'Hello World!';
  }
}
