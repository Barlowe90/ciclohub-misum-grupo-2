import { CicloHubService } from '../ciclohub/ciclohub.service';
import { Bicycle, Station } from '../ciclohub/ciclohub.types';
import { left, right } from '../common/either';
import { DataService } from '../data/data.service';
import { Inscripcion } from '../data/models';
import { StationsService } from './stations.service';

describe('StationsService', () => {
  let service: StationsService;
  let data: jest.Mocked<
    Pick<
      DataService,
      'inscripciones' | 'crearInscripcion' | 'borrarInscripcion' | 'bicisEnTransito'
    >
  >;
  let cicloHub: jest.Mocked<
    Pick<CicloHubService, 'getStations' | 'getStation' | 'getStationBicycles' | 'getBicycles'>
  >;

  const plaza: Station = {
    id: '1',
    nombre: 'Plaza Circular',
    direccion: 'Murcia',
    capacidad: 10,
    bicisDisponibles: 3,
    bicisAncladas: 4,
    huecosLibres: 6,
    disponibilidad: 'DISPONIBLE',
    operativa: true,
  };

  const campus: Station = {
    ...plaza,
    id: '2',
    nombre: 'Campus',
  };

  const inscripcion: Inscripcion = {
    id: 'i-1',
    stationId: '1',
    transportistaId: 't-1',
    createdAt: '2026-12-27T10:00:00.000Z',
  };

  beforeEach(() => {
    data = {
      inscripciones: jest.fn(),
      crearInscripcion: jest.fn(),
      borrarInscripcion: jest.fn(),
      bicisEnTransito: jest.fn(),
    };
    cicloHub = {
      getStations: jest.fn(),
      getStation: jest.fn(),
      getStationBicycles: jest.fn(),
      getBicycles: jest.fn(),
    };

    data.inscripciones.mockResolvedValue(right([inscripcion]));
    data.borrarInscripcion.mockResolvedValue(right({}));
    cicloHub.getStations.mockResolvedValue(right([plaza, campus]));

    service = new StationsService(
      cicloHub as unknown as CicloHubService,
      data as unknown as DataService,
    );
  });

  it('cruza las inscripciones con las estaciones y las ordena por nombre', async () => {
    const resultado = await service.list('t-1');

    expect(data.inscripciones).toHaveBeenCalledWith('t-1');
    expect(cicloHub.getStations).toHaveBeenCalledTimes(1);
    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual({
      stations: [
        { ...campus, subscribed: false },
        { ...plaza, subscribed: true },
      ],
      subscribedCount: 1,
    });
  });

  it('marca todas las estaciones como no inscritas cuando no hay inscripciones', async () => {
    data.inscripciones.mockResolvedValue(right([]));

    const resultado = await service.list('t-1');

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual({
      stations: [
        { ...campus, subscribed: false },
        { ...plaza, subscribed: false },
      ],
      subscribedCount: 0,
    });
  });

  it('cuenta todas las estaciones cuando el transportista está inscrito en ellas', async () => {
    data.inscripciones.mockResolvedValue(
      right([inscripcion, { ...inscripcion, id: 'i-2', stationId: '2' }]),
    );

    const resultado = await service.list('t-1');

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual({
      stations: [
        { ...campus, subscribed: true },
        { ...plaza, subscribed: true },
      ],
      subscribedCount: 2,
    });
  });

  it('no cuenta inscripciones duplicadas ni de estaciones inexistentes', async () => {
    data.inscripciones.mockResolvedValue(
      right([
        inscripcion,
        { ...inscripcion, id: 'i-2' },
        { ...inscripcion, id: 'i-3', stationId: '999' },
      ]),
    );

    const resultado = await service.list('t-1');

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual({
      stations: [
        { ...campus, subscribed: false },
        { ...plaza, subscribed: true },
      ],
      subscribedCount: 1,
    });
  });

  it('devuelve un listado vacío si la API no tiene estaciones', async () => {
    cicloHub.getStations.mockResolvedValue(right([]));

    const resultado = await service.list('t-1');

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual({
      stations: [],
      subscribedCount: 0,
    });
  });

  it('propaga el error de inscripciones sin consultar la API', async () => {
    const error = {
      tipo: 'SERVIDOR_DATOS_NO_DISPONIBLE' as const,
      mensaje: 'No se puede conectar con el servidor de datos.',
    };

    data.inscripciones.mockResolvedValue(left(error));

    const resultado = await service.list('t-1');

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual(error);
    expect(cicloHub.getStations).not.toHaveBeenCalled();
  });

  it('propaga el error al consultar estaciones', async () => {
    const error = {
      tipo: 'CICLOHUB_NO_DISPONIBLE' as const,
      mensaje: 'No se puede conectar con CicloHub.',
    };

    cicloHub.getStations.mockResolvedValue(left(error));

    const resultado = await service.list('t-1');

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual(error);
  });

  describe('subscribe', () => {
    it('guarda la inscripción en una estación en la que no está inscrito', async () => {
      const nueva = { ...inscripcion, id: 'i-2', stationId: '2' };
      data.crearInscripcion.mockResolvedValue(right(nueva));

      const resultado = await service.subscribe('t-1', '2');

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual(nueva);
      expect(data.crearInscripcion).toHaveBeenCalledWith({
        transportistaId: 't-1',
        stationId: '2',
        createdAt: expect.any(String) as string,
      });
    });

    it.each([
      ['una estación en la que ya está inscrito', '1', 'YA_INSCRITO'],
      ['una estación que no existe', '999', 'ESTACION_NO_ENCONTRADA'],
    ])('no guarda nada con %s', async (_caso, stationId, tipo) => {
      const resultado = await service.subscribe('t-1', stationId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({ tipo });
      expect(data.crearInscripcion).not.toHaveBeenCalled();
    });

    it('no guarda nada si no se pueden consultar las estaciones', async () => {
      const error = {
        tipo: 'CICLOHUB_NO_DISPONIBLE' as const,
        mensaje: 'No se puede conectar con CicloHub.',
      };
      cicloHub.getStations.mockResolvedValue(left(error));

      const resultado = await service.subscribe('t-1', '2');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual(error);
      expect(data.crearInscripcion).not.toHaveBeenCalled();
    });
  });

  describe('unsubscribe', () => {
    it('borra solo la inscripción de esa estación', async () => {
      data.inscripciones.mockResolvedValue(
        right([{ ...inscripcion, id: 'i-2', stationId: '2' }, inscripcion]),
      );

      const resultado = await service.unsubscribe('t-1', '1');

      expect(resultado.isRight()).toBe(true);
      expect(data.inscripciones).toHaveBeenCalledWith('t-1');
      expect(data.borrarInscripcion).toHaveBeenCalledTimes(1);
      expect(data.borrarInscripcion).toHaveBeenCalledWith('i-1');
    });

    it('no borra nada si no está inscrito en la estación', async () => {
      const resultado = await service.unsubscribe('t-1', '2');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({ tipo: 'NO_INSCRITO' });
      expect(data.borrarInscripcion).not.toHaveBeenCalled();
    });

    it('no borra nada si no se pueden consultar las inscripciones', async () => {
      const error = {
        tipo: 'CONSULTA_INSCRIPCIONES_FALLIDA' as const,
        mensaje: 'No se han podido consultar las inscripciones.',
      };
      data.inscripciones.mockResolvedValue(left(error));

      const resultado = await service.unsubscribe('t-1', '1');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual(error);
      expect(data.borrarInscripcion).not.toHaveBeenCalled();
    });

    it('devuelve el error si falla el borrado', async () => {
      const error = {
        tipo: 'BORRADO_INSCRIPCION_FALLIDO' as const,
        mensaje: 'No se ha podido guardar la desinscripción.',
      };
      data.borrarInscripcion.mockResolvedValue(left(error));

      const resultado = await service.unsubscribe('t-1', '1');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual(error);
    });
  });

  describe('detail', () => {
    const bici: Bicycle = { id: 'BK-1', modelo: 'Urbana', estado: 'DISPONIBLE' };
    const enTransito: Bicycle = { id: 'BK-9', modelo: 'Plegable', estado: 'EN_TRANSITO' };

    beforeEach(() => {
      cicloHub.getStation.mockResolvedValue(right(plaza));
      cicloHub.getStationBicycles.mockResolvedValue(right([bici]));
      cicloHub.getBicycles.mockResolvedValue(right([enTransito]));
      data.bicisEnTransito.mockResolvedValue(
        right([{ id: 'b-1', transportistaId: 't-1', bicycleId: 'BK-9' }]),
      );
    });

    it('reúne la estación, sus bicicletas y las que tengo en tránsito', async () => {
      const resultado = await service.detail('t-1', '1');

      expect(resultado.value).toEqual({
        station: { ...plaza, subscribed: true },
        bicycles: [bici],
        enTransito: [enTransito],
        motivoNoRecoger: null,
        motivoNoDepositar: null,
      });
      expect(data.bicisEnTransito).toHaveBeenCalledWith('t-1');
      expect(cicloHub.getBicycles).toHaveBeenCalledWith(['BK-9']);
    });

    it.each([
      ['sin bicicletas', { bicisDisponibles: 0 }, 'No hay bicicletas disponibles.', null],
      ['sin huecos', { huecosLibres: 0 }, null, 'No hay huecos libres.'],
      [
        'fuera de servicio',
        { operativa: false },
        'La estación no está operativa.',
        'La estación no está operativa.',
      ],
    ])(
      'indica qué no se puede hacer %s',
      async (_caso, cambio, motivoNoRecoger, motivoNoDepositar) => {
        cicloHub.getStation.mockResolvedValue(right({ ...plaza, ...cambio }));

        const resultado = await service.detail('t-1', '1');

        expect(resultado.value).toMatchObject({ motivoNoRecoger, motivoNoDepositar });
      },
    );

    it('sin bicicletas en tránsito impide depositar', async () => {
      data.bicisEnTransito.mockResolvedValue(right([]));
      cicloHub.getBicycles.mockResolvedValue(right([]));

      const resultado = await service.detail('t-1', '1');

      expect(resultado.value).toMatchObject({
        motivoNoRecoger: null,
        motivoNoDepositar: 'No tienes bicicletas en tránsito.',
      });
    });

    it('sin inscripción impide recoger y depositar', async () => {
      data.inscripciones.mockResolvedValue(right([]));

      const resultado = await service.detail('t-1', '1');

      expect(resultado.value).toMatchObject({
        station: { subscribed: false },
        motivoNoRecoger: 'No estás inscrito en esta estación.',
        motivoNoDepositar: 'No estás inscrito en esta estación.',
      });
    });

    describe('si falla una consulta', () => {
      const errorCicloHub = left({
        tipo: 'CICLOHUB_NO_DISPONIBLE' as const,
        mensaje: 'Sin conexión.',
      });
      const errorDatos = left({
        tipo: 'SERVIDOR_DATOS_NO_DISPONIBLE' as const,
        mensaje: 'Sin conexión.',
      });

      it.each([
        ['la estación', () => cicloHub.getStation.mockResolvedValue(errorCicloHub)],
        ['sus bicicletas', () => cicloHub.getStationBicycles.mockResolvedValue(errorCicloHub)],
        ['mis bicicletas', () => cicloHub.getBicycles.mockResolvedValue(errorCicloHub)],
      ])('devuelve el error de CicloHub al consultar %s', async (_consulta, preparar) => {
        preparar();

        const resultado = await service.detail('t-1', '1');

        expect(resultado.value).toBe(errorCicloHub.value);
      });

      it.each([
        ['las inscripciones', () => data.inscripciones.mockResolvedValue(errorDatos)],
        ['el tránsito', () => data.bicisEnTransito.mockResolvedValue(errorDatos)],
      ])('devuelve el error del servidor de datos al consultar %s', async (_consulta, preparar) => {
        preparar();

        const resultado = await service.detail('t-1', '1');

        expect(resultado.value).toBe(errorDatos.value);
      });
    });
  });
});
