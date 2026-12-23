import { DatoObligatorioError } from '@app/shared-kernel';
import { CodigoActivacion } from '../../../codigos-activacion/domain/aggregates/codigo-activacion';
import { EstadoCodigo } from '../../../codigos-activacion/domain/enums/estado-codigo';
import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { EmailInvalidoError } from '../../../shared/domain/errors/email-invalido.error';
import { Idioma } from '../enums/idioma';
import {
  CodigoActivacionInvalidoError,
  FechaNacimientoInvalidaError,
  TelefonoInvalidoError,
  TextoDemasiadoLargoError,
} from '../errors/cliente.errors';
import { ActivarClienteDatos, Cliente } from './cliente';

describe('Cliente', () => {
  const AHORA = new Date('2026-12-23T10:00:00Z');

  let codigo: CodigoActivacion;
  let datos: ActivarClienteDatos;

  beforeEach(() => {
    codigo = CodigoActivacion.emitir(
      {
        id: 'codigo-1',
        gestorId: 'gestor-1',
        codigoHash: 'hash-codigo',
        validoHasta: new Date('2026-12-24T10:00:00Z'),
      },
      new Date('2026-12-22T10:00:00Z'),
    );

    datos = {
      id: 'cliente-1',
      nombre: 'Ana',
      apellidos: 'García López',
      email: 'ana@example.com',
      telefono: '+34600111222',
      fechaNacimiento: new Date('2000-05-01'),
    };
  });

  describe('Registro válido', () => {
    it('crea un cliente activo asociado al gestor del código', () => {
      const cliente = Cliente.activarConCodigo(codigo, datos, AHORA);

      expect(cliente.id).toBe(datos.id);
      expect(cliente.nombre).toBe(datos.nombre);
      expect(cliente.apellidos).toBe(datos.apellidos);
      expect(cliente.email.valor).toBe(datos.email);
      expect(cliente.telefono.valor).toBe(datos.telefono);
      expect(cliente.fechaNacimiento).toEqual(datos.fechaNacimiento);
      expect(cliente.gestorId).toBe('gestor-1');
      expect(cliente.estado).toBe(EstadoUsuario.ACTIVO);
      expect(cliente.fechaAlta).toEqual(AHORA);
    });

    it('marca el código como usado por el cliente registrado', () => {
      Cliente.activarConCodigo(codigo, datos, AHORA);

      expect(codigo.estado).toBe(EstadoCodigo.USADO);
      expect(codigo.usadoPor).toBe(datos.id);
    });

    it('establece español como idioma por defecto', () => {
      const cliente = Cliente.activarConCodigo(codigo, datos, AHORA);

      expect(cliente.idioma).toBe(Idioma.ES);
    });

    it('permite seleccionar inglés', () => {
      datos.idioma = Idioma.EN;

      const cliente = Cliente.activarConCodigo(codigo, datos, AHORA);

      expect(cliente.idioma).toBe(Idioma.EN);
    });
  });

  describe('Código de activación inválido', () => {
    it('rechaza un código utilizado anteriormente', () => {
      codigo.canjear('otro-cliente', AHORA);

      expect(() => Cliente.activarConCodigo(codigo, datos, AHORA)).toThrow(
        CodigoActivacionInvalidoError,
      );
    });

    it('rechaza un código caducado', () => {
      const fecha = new Date('2026-12-25T10:00:00Z');

      expect(() => Cliente.activarConCodigo(codigo, datos, fecha)).toThrow(
        CodigoActivacionInvalidoError,
      );
    });

    it('rechaza un código revocado', () => {
      codigo.revocar(AHORA);

      expect(() => Cliente.activarConCodigo(codigo, datos, AHORA)).toThrow(
        CodigoActivacionInvalidoError,
      );
    });
  });

  describe('Validación de datos personales', () => {
    it('rechaza un email inválido', () => {
      datos.email = 'email-invalido';

      expect(() => Cliente.activarConCodigo(codigo, datos, AHORA)).toThrow(EmailInvalidoError);

      expect(codigo.estado).toBe(EstadoCodigo.EMITIDO);
    });

    it('rechaza un teléfono inválido', () => {
      datos.telefono = '123';

      expect(() => Cliente.activarConCodigo(codigo, datos, AHORA)).toThrow(TelefonoInvalidoError);

      expect(codigo.estado).toBe(EstadoCodigo.EMITIDO);
    });

    it('rechaza una fecha de nacimiento futura', () => {
      datos.fechaNacimiento = new Date('2027-01-01');

      expect(() => Cliente.activarConCodigo(codigo, datos, AHORA)).toThrow(
        FechaNacimientoInvalidaError,
      );

      expect(codigo.estado).toBe(EstadoCodigo.EMITIDO);
    });

    it('rechaza un nombre vacío', () => {
      datos.nombre = ' ';

      expect(() => Cliente.activarConCodigo(codigo, datos, AHORA)).toThrow(DatoObligatorioError);
    });
  });

  describe('Análisis de valores límite', () => {
    it.each([99, 100])('acepta un nombre de %i caracteres', (longitud) => {
      datos.nombre = 'A'.repeat(longitud);

      const cliente = Cliente.activarConCodigo(codigo, datos, AHORA);

      expect(cliente.nombre).toHaveLength(longitud);
    });

    it('rechaza un nombre de 101 caracteres', () => {
      datos.nombre = 'A'.repeat(101);

      expect(() => Cliente.activarConCodigo(codigo, datos, AHORA)).toThrow(
        TextoDemasiadoLargoError,
      );
    });

    it.each([149, 150])('acepta unos apellidos de %i caracteres', (longitud) => {
      datos.apellidos = 'A'.repeat(longitud);

      const cliente = Cliente.activarConCodigo(codigo, datos, AHORA);

      expect(cliente.apellidos).toHaveLength(longitud);
    });

    it('rechaza unos apellidos de 151 caracteres', () => {
      datos.apellidos = 'A'.repeat(151);

      expect(() => Cliente.activarConCodigo(codigo, datos, AHORA)).toThrow(
        TextoDemasiadoLargoError,
      );
    });
  });
});
