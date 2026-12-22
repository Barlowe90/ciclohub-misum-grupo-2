/** Gestor autenticado que solicita el código. Sale del token. */
export interface GenerarCodigoActivacionCommand {
  gestorId: string;
  /** Correo del usuario al que el gestor ha autorizado. */
  email: string;
}
