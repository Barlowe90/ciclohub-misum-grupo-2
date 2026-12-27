export interface ListarClientesQuery {
  /** Gestor autenticado. Sale del token. */
  gestorId: string;
  /** Texto a buscar en el nombre, los apellidos, el email o el teléfono. */
  busqueda?: string;
}
