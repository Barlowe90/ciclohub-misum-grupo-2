import { DomainEvent } from '@app/shared-kernel';

export class OperarioDadoDeAlta extends DomainEvent {
  readonly nombre = 'usuarios.operario.dado-de-alta';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly gestorId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}
