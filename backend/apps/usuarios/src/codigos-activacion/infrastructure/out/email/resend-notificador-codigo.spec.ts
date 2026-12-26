import { Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { Email } from '../../../../shared/domain/value-objects/email';
import { EnvioCodigoFallidoError } from '../../../domain/errors/codigo-activacion.errors';
import { ResendNotificadorCodigo } from './resend-notificador-codigo';

const REMITENTE = 'CicloHub <holaaa@ciclohub.test>';
const ENVIO = {
  email: Email.crear('ana@ejemplo.com'),
  codigo: '7K2M-QX9D-4HRT',
  validoHasta: new Date('2026-12-29T10:00:00Z'),
};

describe('ResendNotificadorCodigo', () => {
  let send: jest.Mock;
  let notificador: ResendNotificadorCodigo;

  beforeEach(() => {
    send = jest.fn().mockResolvedValue({ data: { id: 'correo-1' }, error: null });
    notificador = new ResendNotificadorCodigo({ emails: { send } } as unknown as Resend, REMITENTE);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('envía el correo al usuario desde el remitente configurado', async () => {
    const resultado = await notificador.enviar(ENVIO);

    expect(resultado.isRight()).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ from: REMITENTE, to: 'ana@ejemplo.com' }),
    );
  });

  it.each(['text', 'html'])(
    'incluye el código y su caducidad en la versión %s',
    async (version) => {
      await notificador.enviar(ENVIO);

      const [correo] = send.mock.calls[0] as [Record<string, string>];
      expect(correo[version]).toContain('7K2M-QX9D-4HRT');
      expect(correo[version]).toContain('29 de diciembre de 2026');
    },
  );

  it('avisa si Resend devuelve un error, sin escribir el código en el log', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    send.mockResolvedValue({
      data: null,
      error: { name: 'validation_error', message: 'Dominio sin verificar' },
    });
    const resultado = await notificador.enviar(ENVIO);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(EnvioCodigoFallidoError);

    expect(log).toHaveBeenCalledWith(expect.stringContaining('Dominio sin verificar'));
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining(ENVIO.codigo));
  });
});
