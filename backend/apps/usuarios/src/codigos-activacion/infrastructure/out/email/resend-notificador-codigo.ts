import { Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { EnvioCodigo, NotificadorCodigo } from '../../../application/ports/notificador-codigo.port';
import { EnvioCodigoFallidoError } from '../../../domain/errors/codigo-activacion.errors';
import { Either, left, right } from '@app/shared-kernel';

const FORMATO_FECHA = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});

export class ResendNotificadorCodigo extends NotificadorCodigo {
  private readonly logger = new Logger(ResendNotificadorCodigo.name);

  constructor(
    private readonly resend: Resend,
    private readonly remitente: string,
  ) {
    super();
  }

  async enviar({
    email,
    codigo,
    validoHasta,
  }: EnvioCodigo): Promise<Either<EnvioCodigoFallidoError, void>> {
    const caducidad = FORMATO_FECHA.format(validoHasta);

    // Resend no lanza excepciones, devuelve el fallo en `error`.
    // Utilizamos el campo `text` por si hay un error al cargar el html
    const { error } = await this.resend.emails.send({
      from: this.remitente,
      to: email.valor,
      subject: 'Tu código de activación de CicloHub',
      text: `Tu código de activación es ${codigo}. Puedes usarlo hasta el ${caducidad}.`,
      html: `
        <p>Tu gestor te ha invitado a unirte a CicloHub.</p>
        <p>Tu código de activación es <strong>${codigo}</strong>.</p>
        <p>Puedes usarlo una sola vez, hasta el ${caducidad}.</p>
      `,
    });

    if (error) {
      this.logger.error(`Resend no ha enviado el correo: ${error.name} - ${error.message}`);
      return left(new EnvioCodigoFallidoError());
    }
    return right(undefined);
  }
}
