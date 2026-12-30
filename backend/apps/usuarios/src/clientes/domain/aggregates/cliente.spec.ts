import { DatoObligatorioError, TransicionInvalidaError } from '@app/shared-kernel';
import { CodigoActivacion } from '../../../codigos-activacion/domain/aggregates/codigo-activacion';
import { EstadoCodigo } from '../../../codigos-activacion/domain/enums/estado-codigo';
import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { EmailInvalidoError } from '../../../shared/domain/errors/email-invalido.error';
import { Email } from '../../../shared/domain/value-objects/email';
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
        email: Email.crear('ana@ejemplo.com'),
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
      passwordHash: 'hash-password',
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
      expect(cliente.passwordHash).toBe(datos.passwordHash);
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

    it('genera el evento de dominio ClienteRegistrado', () => {
      const cliente = Cliente.activarConCodigo(codigo, datos, AHORA);

      const eventos = cliente.extraerEventos();

      expect(eventos).toHaveLength(1);
      expect(eventos[0]).toMatchObject({
        nombre: 'usuarios.cliente.registrado',
        gestorId: 'gestor-1',
        email: datos.email,
      });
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

    it('rechaza una fecha de nacimiento inválida', () => {
      datos.fechaNacimiento = new Date('fecha-invalida');

      expect(() => Cliente.activarConCodigo(codigo, datos, AHORA)).toThrow(
        FechaNacimientoInvalidaError,
      );

      expect(codigo.estado).toBe(EstadoCodigo.EMITIDO);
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

    it('acepta una fecha de nacimiento igual a la fecha actual', () => {
      datos.fechaNacimiento = new Date(AHORA);

      const cliente = Cliente.activarConCodigo(codigo, datos, AHORA);

      expect(cliente.fechaNacimiento).toEqual(AHORA);
    });
  });

  describe('Baja de usuario (SCRUM-19)', () => {
    const FECHA_BAJA = new Date('2026-12-24T12:00:00Z');
    let cliente: Cliente;

    beforeEach(() => {
      cliente = Cliente.activarConCodigo(codigo, datos, AHORA);
      cliente.extraerEventos();
    });

    it('da de baja a un cliente activo y registra la fecha de baja', () => {
      expect(cliente.estaActivo()).toBe(true);
      expect(cliente.fechaBaja).toBeUndefined();

      cliente.darDeBaja(FECHA_BAJA);

      expect(cliente.estado).toBe(EstadoUsuario.BAJA);
      expect(cliente.estaActivo()).toBe(false);
      expect(cliente.fechaBaja).toEqual(FECHA_BAJA);
    });

    it('conserva la identidad, el gestor y los datos del cliente dado de baja', () => {
      cliente.darDeBaja(FECHA_BAJA);

      expect(cliente.id).toBe(datos.id);
      expect(cliente.gestorId).toBe('gestor-1');
      expect(cliente.email.valor).toBe(datos.email);
      expect(cliente.nombre).toBe(datos.nombre);
      expect(cliente.apellidos).toBe(datos.apellidos);
      expect(cliente.telefono.valor).toBe(datos.telefono);
      expect(cliente.fechaNacimiento).toEqual(datos.fechaNacimiento);
      expect(cliente.fechaAlta).toEqual(AHORA);
    });

    it('rechaza una segunda baja sin cambiar la fecha ni generar otro evento', () => {
      cliente.darDeBaja(FECHA_BAJA);
      cliente.extraerEventos();
      const fechaSegundaBaja = new Date('2026-12-25T12:00:00Z');

      expect(() => cliente.darDeBaja(fechaSegundaBaja)).toThrow(TransicionInvalidaError);

      expect(cliente.estado).toBe(EstadoUsuario.BAJA);
      expect(cliente.fechaBaja).toEqual(FECHA_BAJA);
      expect(cliente.extraerEventos()).toHaveLength(0);
    });

    it('registra un único evento de baja con la identidad del usuario y su gestor', () => {
      cliente.darDeBaja(FECHA_BAJA);

      const eventos = cliente.extraerEventos();

      expect(eventos).toHaveLength(1);
      expect(eventos[0]).toMatchObject({
        nombre: 'usuarios.usuario.dado-de-baja',
        agregadoId: datos.id,
        gestorId: 'gestor-1',
        ocurridoEn: FECHA_BAJA,
      });
    });
  });
});
