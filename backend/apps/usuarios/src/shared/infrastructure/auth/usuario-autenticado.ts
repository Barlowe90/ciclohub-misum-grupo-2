export const Rol = {
  ADMIN: 'ADMIN',
  GESTOR: 'GESTOR',
} as const;

export type Rol = (typeof Rol)[keyof typeof Rol];

/**
 * `sub` es el id de quien inicia sesión.
 * `gestorId` solo lo llevan los usuarios que actúan en nombre de un gestor.
 */
export interface UsuarioAutenticado {
  sub: string;
  rol: Rol;
  gestorId?: string;
}

export interface RequestAutenticada {
  headers: Record<string, string | string[] | undefined>;
  usuario?: UsuarioAutenticado;
}

const ROLES: readonly string[] = Object.values(Rol);

/** Type Guard donde si se devuelve true, valor se trata como UsuarioAutenticado */
export const esUsuarioAutenticado = (valor: unknown): valor is UsuarioAutenticado => {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }
  const { sub, rol, gestorId } = valor as Record<string, unknown>;
  return (
    typeof sub === 'string' &&
    typeof rol === 'string' &&
    ROLES.includes(rol) &&
    (gestorId === undefined || typeof gestorId === 'string')
  );
};
