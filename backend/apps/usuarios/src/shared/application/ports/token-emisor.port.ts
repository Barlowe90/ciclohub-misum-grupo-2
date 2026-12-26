/** Datos que viajan en el token de acceso. El administrador no lleva gestorId. */
export interface TokenPayload {
  sub: string;
  rol: 'ADMIN' | 'CLIENTE';
  gestorId?: string;
}

export abstract class TokenEmisor {
  abstract emitir(payload: TokenPayload): Promise<string>;
}
