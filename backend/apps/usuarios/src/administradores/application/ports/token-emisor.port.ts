export const ROL_ADMINISTRADOR = 'ADMIN';

/** Datos que viajan en el token de acceso. El administrador no lleva gestorId. */
export interface TokenPayload {
  sub: string;
  rol: typeof ROL_ADMINISTRADOR;
}

export abstract class TokenEmisor {
  abstract emitir(payload: TokenPayload): Promise<string>;
}
