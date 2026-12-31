export interface AltaOperarioCommand {
  /** Gestor autenticado. Sale del token. */
  gestorId: string;
  nombre: string;
  email: string;
  /** Contraseña inicial en claro. Solo se guarda su hash. */
  password: string;
}
