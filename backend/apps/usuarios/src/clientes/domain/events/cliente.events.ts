import { DomainEvent } from '@app/shared-kernel';

export class ClienteRegistrado extends DomainEvent {
  readonly nombre = 'usuarios.cliente.registrado';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly gestorId: string,
    readonly email: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}
