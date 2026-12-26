import { Email } from '../../../shared/domain/value-objects/email';

export interface EnvioCodigo {
  email: Email;
  /** Código en claro: solo viaja en el correo, nunca se guarda. */
  codigo: string;
  validoHasta: Date;
}

/** Hace llegar el código al usuario. Lanza `EnvioCodigoFallidoError` si falla. */
export abstract class NotificadorCodigo {
  abstract enviar(envio: EnvioCodigo): Promise<void>;
}
