import { DomainEvent } from '@app/shared-kernel';

export class UsuarioDadoDeBaja extends DomainEvent {
  readonly nombre = 'usuarios.usuario.dado-de-baja';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly gestorId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}
