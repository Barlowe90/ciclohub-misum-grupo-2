import { SetMetadata } from '@nestjs/common';
import { Rol } from './usuario-autenticado';

export const ROLES_KEY = 'roles';

/** Roles que pueden usar la ruta. Requiere `JwtAuthGuard` antes de `RolesGuard`. */
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);
