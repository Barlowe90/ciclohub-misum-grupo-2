import { availability, toStation } from './ciclohub.mapper';

describe('CicloHub mapper', () => {
  const estacion = {
    id: '1',
    nombre: 'Plaza Circular',
    direccion: 'Murcia',
    capacidad: 10,
    bicisDisponibles: 3,
    bicisAncladas: 4,
    estado: 'ACTIVA',
  };

  describe('availability', () => {
    it.each([
      [1, 1, 'DISPONIBLE'],
      [0, 1, 'SIN_BICIS'],
      [1, 0, 'SIN_HUECOS'],
      [0, 0, 'SIN_HUECOS'],
    ])('con %i bicis y %i huecos devuelve %s', (bicis, huecos, esperado) => {
      expect(availability(bicis, huecos)).toBe(esperado);
    });
  });

  describe('toStation', () => {
    it('convierte una estación válida y calcula los huecos libres', () => {
      const resultado = toStation(estacion);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual({
        id: '1',
        nombre: 'Plaza Circular',
        direccion: 'Murcia',
        capacidad: 10,
        bicisDisponibles: 3,
        bicisAncladas: 4,
        huecosLibres: 6,
        disponibilidad: 'DISPONIBLE',
        operativa: true,
      });
    });

    it('acepta los nombres alternativos y convierte números en texto', () => {
      const resultado = toStation({
        _id: 2,
        name: 'Campus',
        address: 'Espinardo',
        capacity: '10',
        availableBikes: '2',
        dockedBikes: '4',
        freeSlots: '6',
        status: 'mantenimiento',
      });

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual({
        id: '2',
        nombre: 'Campus',
        direccion: 'Espinardo',
        capacidad: 10,
        bicisDisponibles: 2,
        bicisAncladas: 4,
        huecosLibres: 6,
        disponibilidad: 'DISPONIBLE',
        operativa: false,
      });
    });

    it('asigna valores por defecto si faltan el estado y la dirección', () => {
      const resultado = toStation({
        ...estacion,
        estado: undefined,
        direccion: undefined,
      });

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toMatchObject({
        direccion: '',
        operativa: true,
      });
    });

    it.each(['INACTIVA', 'MANTENIMIENTO', 'FUERA_DE_SERVICIO'])(
      'considera no operativa una estación con estado %s',
      (estado) => {
        const resultado = toStation({ ...estacion, estado });

        expect(resultado.isRight()).toBe(true);
        expect(resultado.value).toMatchObject({ operativa: false });
      },
    );

    it.each([
      [0, 0, 0, 'SIN_HUECOS'],
      [10, 0, 0, 'SIN_BICIS'],
      [10, 10, 10, 'SIN_HUECOS'],
      [10, 9, 9, 'DISPONIBLE'],
    ])(
      'acepta capacidad %i, %i disponibles y %i ancladas',
      (capacidad, bicisDisponibles, bicisAncladas, disponibilidad) => {
        const resultado = toStation({
          ...estacion,
          capacidad,
          bicisDisponibles,
          bicisAncladas,
        });

        expect(resultado.isRight()).toBe(true);
        expect(resultado.value).toMatchObject({
          huecosLibres: capacidad - bicisAncladas,
          disponibilidad,
        });
      },
    );

    it.each([[null], [[]], ['estacion']])('rechaza un formato inválido: %p', (raw) => {
      const resultado = toStation(raw);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual({
        tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
        mensaje: 'El formato de la estación no es válido.',
      });
    });

    it.each([
      ['id de tipo inválido', { id: false }],
      ['id vacío', { id: ' ' }],
      ['nombre de tipo inválido', { nombre: 123 }],
      ['nombre vacío', { nombre: ' ' }],
      ['capacidad ausente', { capacidad: undefined }],
      ['capacidad negativa', { capacidad: -1 }],
      ['capacidad decimal', { capacidad: 10.5 }],
      ['capacidad fuera de rango', { capacidad: Number.MAX_SAFE_INTEGER + 1 }],
      ['capacidad en blanco', { capacidad: ' ' }],
      ['bicis disponibles ausentes', { bicisDisponibles: undefined }],
      ['bicis ancladas ausentes', { bicisAncladas: undefined }],
      ['más bicis disponibles que ancladas', { bicisDisponibles: 5 }],
      ['más bicis ancladas que capacidad', { bicisAncladas: 11 }],
    ])('rechaza %s', (_caso, cambios) => {
      const resultado = toStation({ ...estacion, ...cambios });

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual({
        tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
        mensaje: 'La información recibida de la estación no es válida.',
      });
    });

    it.each([-1, 11])('rechaza %i huecos libres fuera de rango', (huecosLibres) => {
      const resultado = toStation({ ...estacion, huecosLibres });

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual({
        tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
        mensaje: 'El número de huecos de la estación no es válido.',
      });
    });

    it.each([{ estado: false }, { direccion: 123 }])(
      'rechaza estado o dirección inválidos: %p',
      (cambios) => {
        const resultado = toStation({ ...estacion, ...cambios });

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toEqual({
          tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
          mensaje: 'El estado o la dirección de la estación no son válidos.',
        });
      },
    );

    it.each([[' '], [''], [null], [false], [true], [[]]])(
      'rechaza un valor no numérico o vacío en bicis disponibles: %p',
      (valor) => {
        const resultado = toStation({
          ...estacion,
          bicisDisponibles: valor,
        });

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toEqual({
          tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
          mensaje: 'La información recibida de la estación no es válida.',
        });
      },
    );

    it.each(['huecos', 'slots', 'numPuestos'])(
      'acepta el campo alternativo de capacidad %s',
      (campo) => {
        const resultado = toStation({
          id: '1',
          nombre: 'Plaza Circular',
          [campo]: 10,
          bicicletasDisponibles: 3,
          bicicletasAncladas: 4,
          ubicacion: 'Murcia',
        });

        expect(resultado.isRight()).toBe(true);
        expect(resultado.value).toMatchObject({
          capacidad: 10,
          bicisDisponibles: 3,
          bicisAncladas: 4,
          huecosLibres: 6,
          direccion: 'Murcia',
          disponibilidad: 'DISPONIBLE',
        });
      },
    );

    it('rechaza freeSlots cuando supera la capacidad', () => {
      const resultado = toStation({
        ...estacion,
        freeSlots: 11,
      });

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual({
        tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
        mensaje: 'El número de huecos de la estación no es válido.',
      });
    });
  });
});
