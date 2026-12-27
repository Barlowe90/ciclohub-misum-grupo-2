import axios, { AxiosError, AxiosInstance, AxiosResponse } from 'axios';
import { config } from '../config';
import { CicloHubService } from './ciclohub.service';

describe('CicloHubService', () => {
  let get: jest.Mock;
  let create: jest.SpyInstance;
  let service: CicloHubService;

  const estacion = {
    id: '1',
    nombre: 'Plaza Circular',
    capacidad: 10,
    bicisDisponibles: 3,
    bicisAncladas: 4,
  };

  beforeEach(() => {
    get = jest.fn();
    create = jest.spyOn(axios, 'create').mockReturnValue({
      get,
    } as unknown as AxiosInstance);

    service = new CicloHubService();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['', {}],
    ['token-prueba', { Authorization: 'Bearer token-prueba' }],
  ])('configura Axios con token %s', (token, headers) => {
    jest.replaceProperty(config, 'cicloHubToken', token);
    service = new CicloHubService();

    expect(create).toHaveBeenLastCalledWith({
      baseURL: config.cicloHubUrl,
      timeout: 4000,
      headers,
    });
  });

  it('consulta y convierte varias estaciones de la API', async () => {
    get.mockResolvedValue({
      data: [
        estacion,
        {
          ...estacion,
          id: '2',
          nombre: 'Campus',
          bicisDisponibles: 0,
        },
      ],
    });

    const resultado = await service.getStations();

    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/stations');
    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual([
      {
        ...estacion,
        direccion: '',
        huecosLibres: 6,
        disponibilidad: 'DISPONIBLE',
        operativa: true,
      },
      {
        ...estacion,
        id: '2',
        nombre: 'Campus',
        direccion: '',
        bicisDisponibles: 0,
        huecosLibres: 6,
        disponibilidad: 'SIN_BICIS',
        operativa: true,
      },
    ]);
  });

  it('devuelve una única estación cuando la API contiene un elemento', async () => {
    get.mockResolvedValue({ data: [estacion] });

    const resultado = await service.getStations();

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual([
      {
        ...estacion,
        direccion: '',
        huecosLibres: 6,
        disponibilidad: 'DISPONIBLE',
        operativa: true,
      },
    ]);
  });

  it('devuelve una lista vacía cuando no hay estaciones', async () => {
    get.mockResolvedValue({ data: [] });

    const resultado = await service.getStations();

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual([]);
  });

  it('rechaza una respuesta que no sea un array', async () => {
    get.mockResolvedValue({ data: estacion });

    const resultado = await service.getStations();

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual({
      tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
      mensaje: 'La respuesta de estaciones no es válida.',
    });
  });

  it('rechaza toda la respuesta si una estación es inválida', async () => {
    get.mockResolvedValue({
      data: [estacion, { ...estacion, id: '2', capacidad: -1 }],
    });

    const resultado = await service.getStations();

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual({
      tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
      mensaje: 'La información recibida de la estación no es válida.',
    });
  });

  it('devuelve un error de disponibilidad si no hay conexión', async () => {
    get.mockRejectedValue(new AxiosError('connect ECONNREFUSED'));

    const resultado = await service.getStations();

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual({
      tipo: 'CICLOHUB_NO_DISPONIBLE',
      mensaje: 'No se puede conectar con CicloHub.',
    });
  });

  it('devuelve un error de consulta ante una respuesta HTTP fallida', async () => {
    const error = new AxiosError('Error 500');
    error.response = { status: 500 } as AxiosResponse;
    get.mockRejectedValue(error);

    const resultado = await service.getStations();

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual({
      tipo: 'CONSULTA_ESTACIONES_FALLIDA',
      mensaje: 'No se han podido consultar las estaciones.',
    });
  });

  it('controla errores inesperados que no sean de Axios', async () => {
    get.mockRejectedValue(new Error('Error inesperado'));

    const resultado = await service.getStations();

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual({
      tipo: 'CONSULTA_ESTACIONES_FALLIDA',
      mensaje: 'No se han podido consultar las estaciones.',
    });
  });
});
