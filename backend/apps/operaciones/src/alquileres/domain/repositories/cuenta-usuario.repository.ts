export abstract class CuentaUsuarioRepository {
  abstract estaBloqueado(usuarioId: string): Promise<boolean>;
}
