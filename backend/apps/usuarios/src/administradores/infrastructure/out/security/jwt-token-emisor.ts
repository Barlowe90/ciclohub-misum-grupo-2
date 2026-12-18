import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { TokenEmisor, TokenPayload } from '../../../application/ports/token-emisor.port';

@Injectable()
export class JwtTokenEmisor extends TokenEmisor {
  constructor(private readonly jwtService: JwtService) {
    super();
  }

  emitir(payload: TokenPayload): Promise<string> {
    return this.jwtService.signAsync({ ...payload });
  }
}
