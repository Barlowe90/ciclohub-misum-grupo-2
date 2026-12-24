import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { DataService } from '../data/data.service';
import { Transportista } from '../data/models';
import { AuthService, RegisterDto } from './auth.service';

const PASSWORD = 'secreta123';

const formulario = (cambios: RegisterDto = {}): RegisterDto => ({
  nombre: 'Ana López',
  email: 'ana@ejemplo.com',
  password: PASSWORD,
  passwordConfirm: PASSWORD,
  ...cambios,
});

describe('AuthService', () => {
  let findTransportistaByEmail: jest.Mock;
  let createTransportista: jest.Mock<Promise<Transportista>, [Omit<Transportista, 'id'>]>;
  let service: AuthService;

  beforeEach(() => {
    findTransportistaByEmail = jest.fn().mockResolvedValue(null);
    createTransportista = jest.fn((datos: Omit<Transportista, 'id'>) =>
      Promise.resolve({ id: 't-1', ...datos }),
    );
    service = new AuthService({
      findTransportistaByEmail,
      createTransportista,
    } as unknown as DataService);
  });

  describe('validateRegister', () => {
    it('no devuelve errores si el formulario es correcto', () => {
      expect(service.validateRegister(formulario())).toEqual([]);
    });

    it.each([
      ['falta el nombre', { nombre: undefined }, 'Indica tu nombre completo (nombre y apellidos).'],
      [
        'faltan los apellidos',
        { nombre: 'Ana' },
        'Indica tu nombre completo (nombre y apellidos).',
      ],
      ['falta el email', { email: undefined }, 'El email no tiene un formato válido.'],
      ['el email no tiene @', { email: 'ana.ejemplo.com' }, 'El email no tiene un formato válido.'],
      ['el email no tiene dominio', { email: 'ana@' }, 'El email no tiene un formato válido.'],
      [
        'la contraseña tiene 7 caracteres',
        { password: '1234567', passwordConfirm: '1234567' },
        'La contraseña debe tener al menos 8 caracteres.',
      ],
      [
        'las contraseñas no coinciden',
        { passwordConfirm: 'otra-clave' },
        'Las contraseñas no coinciden.',
      ],
    ])('avisa si %s', (_caso, cambios, mensaje) => {
      expect(service.validateRegister(formulario(cambios))).toEqual([mensaje]);
    });

    it('acepta una contraseña de 8 caracteres, el mínimo', () => {
      const datos = formulario({ password: '12345678', passwordConfirm: '12345678' });

      expect(service.validateRegister(datos)).toEqual([]);
    });

    it('devuelve todos los errores a la vez si el formulario está vacío', () => {
      expect(service.validateRegister({})).toHaveLength(3);
    });
  });

  describe('register', () => {
    it('crea la cuenta y no devuelve la contraseña', async () => {
      const creado = await service.register(formulario());

      expect(creado).toMatchObject({ id: 't-1', nombre: 'Ana López', email: 'ana@ejemplo.com' });
      expect(creado).not.toHaveProperty('password');
    });

    it('guarda el hash bcrypt de la contraseña y nunca el texto en claro', async () => {
      await service.register(formulario());

      const guardado = createTransportista.mock.calls[0][0];
      expect(await bcrypt.compare(PASSWORD, guardado.password)).toBe(true);
      expect(JSON.stringify(guardado)).not.toContain(PASSWORD);
    });

    it('normaliza el nombre y el email antes de buscar y de guardar', async () => {
      await service.register(formulario({ nombre: '  Ana   López ', email: ' Ana@Ejemplo.COM ' }));

      expect(findTransportistaByEmail).toHaveBeenCalledWith('ana@ejemplo.com');
      expect(createTransportista).toHaveBeenCalledWith(
        expect.objectContaining({ nombre: 'Ana López', email: 'ana@ejemplo.com' }),
      );
    });

    it('rechaza un formulario no válido y no crea la cuenta', async () => {
      await expect(service.register({})).rejects.toThrow(BadRequestException);

      expect(createTransportista).not.toHaveBeenCalled();
    });

    it('rechaza un email ya registrado y no crea la cuenta', async () => {
      findTransportistaByEmail.mockResolvedValue({ id: 't-0', email: 'ana@ejemplo.com' });

      await expect(service.register(formulario())).rejects.toThrow(ConflictException);

      expect(createTransportista).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    let transportista: Transportista;

    beforeEach(async () => {
      transportista = {
        id: 't-1',
        nombre: 'Ana López',
        email: 'ana@ejemplo.com',
        password: await bcrypt.hash(PASSWORD, 4),
        createdAt: '2026-01-01T00:00:00.000Z',
      };
    });

    it('autentica al transportista con credenciales correctas', async () => {
      findTransportistaByEmail.mockResolvedValue(transportista);

      const resultado = await service.login({
        email: transportista.email,
        password: PASSWORD,
      });

      expect(resultado).toEqual({
        id: transportista.id,
        nombre: transportista.nombre,
        email: transportista.email,
        createdAt: transportista.createdAt,
      });

      expect(resultado).not.toHaveProperty('password');
    });

    it('rechaza una contraseña incorrecta', async () => {
      findTransportistaByEmail.mockResolvedValue(transportista);

      await expect(
        service.login({
          email: transportista.email,
          password: 'incorrecta',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rechaza un correo no registrado', async () => {
      findTransportistaByEmail.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'desconocido@ejemplo.com',
          password: PASSWORD,
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
