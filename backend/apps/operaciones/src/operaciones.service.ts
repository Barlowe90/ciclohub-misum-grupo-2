import { Injectable } from '@nestjs/common';

@Injectable()
export class OperacionesService {
  getHello(): string {
    return 'Hello World!';
  }
}
