import { ServiceUnavailableException } from '@nestjs/common';
import axios, { AxiosError, AxiosInstance, AxiosResponse } from 'axios';
import { DataService } from './data.service';

const TRANSPORTISTA = {
  id: 't-1',
  nombre: 'Ana López',
  email: 'ana@ejemplo.com',
  password: 'hash',
  createdAt: '2026-12-22T10:00:00.000Z',
};

describe('DataService', () => {
  let get: jest.Mock;
  let post: jest.Mock;
  let borrar: jest.Mock;
  let service: DataService;

  beforeEach(() => {
    get = jest.fn().mockResolvedValue({ data: [TRANSPORTISTA] });
    post = jest.fn().mockResolvedValue({ data: TRANSPORTISTA });
    borrar = jest.fn();
    jest
      .spyOn(axios, 'create')
      .mockReturnValue({ get, post, delete: borrar } as unknown as AxiosInstance);
    service = new DataService();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('busca un transportista por su email', async () => {
    await expect(service.findTransportistaByEmail('ana@ejemplo.com')).resolves.toEqual(
      TRANSPORTISTA,
    );
    expect(get).toHaveBeenCalledWith('/transportistas', {
      params: { _where: '{"email":{"eq":"ana@ejemplo.com"}}' },
    });
  });

  it('devuelve null si no hay ningún transportista con ese email', async () => {
    get.mockResolvedValue({ data: [] });

    await expect(service.findTransportistaByEmail('ana@ejemplo.com')).resolves.toBeNull();
  });

  it('crea un transportista', async () => {
    const { id, ...datos } = TRANSPORTISTA;

    await expect(service.createTransportista(datos)).resolves.toMatchObject({ id });
    expect(post).toHaveBeenCalledWith('/transportistas', datos);
  });

  it('avisa si json-server no responde', async () => {
    get.mockRejectedValue(new AxiosError('connect ECONNREFUSED'));

    await expect(service.findTransportistaByEmail('ana@ejemplo.com')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('deja pasar los errores que devuelve json-server', async () => {
    const error = new AxiosError('Error 500');
    error.response = { status: 500 } as AxiosResponse;
    get.mockRejectedValue(error);

    await expect(service.findTransportistaByEmail('ana@ejemplo.com')).rejects.toBe(error);
  });

  it('consulta las inscripciones de un transportista', async () => {
    const inscripciones = [
      {
        id: 'i-1',
        transportistaId: 't-1',
        stationId: '1',
        createdAt: '2026-12-27T10:00:00.000Z',
      },
    ];

    get.mockResolvedValue({ data: inscripciones });

    const resultado = await service.inscripciones('t-1');

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual(inscripciones);

    expect(get).toHaveBeenCalledWith('/inscripciones', {
      params: {
        _where: '{"transportistaId":{"eq":"t-1"}}',
      },
    });
  });

  it('devuelve una lista vacía si el transportista no tiene inscripciones', async () => {
    get.mockResolvedValue({ data: [] });

    const resultado = await service.inscripciones('t-1');

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual([]);
  });

  it('devuelve un error cuando json-server no está disponible', async () => {
    get.mockRejectedValue(new AxiosError('connect ECONNREFUSED'));

    const resultado = await service.inscripciones('t-1');

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual({
      tipo: 'SERVIDOR_DATOS_NO_DISPONIBLE',
      mensaje: 'No se puede conectar con el servidor de datos.',
    });
  });

  it('devuelve un error cuando falla la consulta de inscripciones', async () => {
    const error = new AxiosError('Error 500');
    error.response = { status: 500 } as AxiosResponse;
    get.mockRejectedValue(error);

    const resultado = await service.inscripciones('t-1');

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual({
      tipo: 'CONSULTA_INSCRIPCIONES_FALLIDA',
      mensaje: 'No se han podido consultar las inscripciones.',
    });
  });

  describe('crearInscripcion', () => {
    const nueva = { transportistaId: 't-1', stationId: '1', createdAt: '2026-12-27T10:00:00.000Z' };

    it('guarda la inscripción y la devuelve con su id', async () => {
      post.mockResolvedValue({ data: { ...nueva, id: 'i-1' } });

      const resultado = await service.crearInscripcion(nueva);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual({ ...nueva, id: 'i-1' });
      expect(post).toHaveBeenCalledWith('/inscripciones', nueva);
    });

    it('devuelve un error si json-server no la puede guardar', async () => {
      const error = new AxiosError('Error 500');
      error.response = { status: 500 } as AxiosResponse;
      post.mockRejectedValue(error);

      const resultado = await service.crearInscripcion(nueva);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual({
        tipo: 'GUARDADO_INSCRIPCION_FALLIDO',
        mensaje: 'No se ha podido guardar la inscripción.',
      });
    });
  });

  describe('borrarInscripcion', () => {
    it('borra la inscripción por su id', async () => {
      borrar.mockResolvedValue({ data: {} });

      const resultado = await service.borrarInscripcion('i-1');

      expect(resultado.isRight()).toBe(true);
      expect(borrar).toHaveBeenCalledWith('/inscripciones/i-1');
    });

    it('devuelve un error si json-server no la puede borrar', async () => {
      const error = new AxiosError('Error 500');
      error.response = { status: 500 } as AxiosResponse;
      borrar.mockRejectedValue(error);

      const resultado = await service.borrarInscripcion('i-1');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual({
        tipo: 'BORRADO_INSCRIPCION_FALLIDO',
        mensaje: 'No se ha podido guardar la desinscripción.',
      });
    });
  });

  it('consulta las bicicletas en tránsito de un transportista', async () => {
    const enTransito = [{ id: 'b-1', transportistaId: 't-1', bicycleId: 'BK-1' }];
    get.mockResolvedValue({ data: enTransito });

    const resultado = await service.bicisEnTransito('t-1');

    expect(resultado.value).toEqual(enTransito);
    expect(get).toHaveBeenCalledWith('/bicisEnTransito', {
      params: { _where: '{"transportistaId":{"eq":"t-1"}}' },
    });
  });
});
