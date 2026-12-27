import { Either, left, right } from '../common/either';
import { CicloHubError } from './ciclohub.errors';
import { Station, StationAvailability } from './ciclohub.types';

function pick(source: Record<string, unknown>, ...keys: string[]): unknown {
  return keys.map((key) => source[key]).find((value) => value !== undefined);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown): number | undefined {
  if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) {
    return undefined;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number >= 0 ? number : undefined;
}

export function availability(bicisDisponibles: number, huecosLibres: number): StationAvailability {
  if (huecosLibres <= 0) {
    return 'SIN_HUECOS';
  }
  if (bicisDisponibles <= 0) {
    return 'SIN_BICIS';
  }

  return 'DISPONIBLE';
}

export function toStation(raw: unknown): Either<CicloHubError, Station> {
  if (!isRecord(raw)) {
    return left({
      tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
      mensaje: 'El formato de la estación no es válido.',
    });
  }

  const id = pick(raw, 'id', '_id');
  const nombre = pick(raw, 'nombre', 'name');

  const capacidad = toNumber(pick(raw, 'capacidad', 'capacity', 'huecos', 'slots', 'numPuestos'));

  const bicisDisponibles = toNumber(
    pick(raw, 'bicisDisponibles', 'bicicletasDisponibles', 'availableBikes'),
  );

  const bicisAncladas = toNumber(pick(raw, 'bicisAncladas', 'bicicletasAncladas', 'dockedBikes'));

  if (
    (typeof id !== 'string' && typeof id !== 'number') ||
    String(id).trim() === '' ||
    typeof nombre !== 'string' ||
    nombre.trim() === '' ||
    capacidad === undefined ||
    bicisDisponibles === undefined ||
    bicisAncladas === undefined ||
    bicisDisponibles > bicisAncladas ||
    bicisAncladas > capacidad
  ) {
    return left({
      tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
      mensaje: 'La información recibida de la estación no es válida.',
    });
  }

  const huecosLibres = toNumber(
    pick(raw, 'huecosLibres', 'freeSlots') ?? capacidad - bicisAncladas,
  );

  if (huecosLibres === undefined || huecosLibres > capacidad) {
    return left({
      tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
      mensaje: 'El número de huecos de la estación no es válido.',
    });
  }

  const estado = pick(raw, 'estado', 'status') ?? 'ACTIVA';
  const direccion = pick(raw, 'direccion', 'address', 'ubicacion') ?? '';

  if (typeof estado !== 'string' || typeof direccion !== 'string') {
    return left({
      tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
      mensaje: 'El estado o la dirección de la estación no son válidos.',
    });
  }

  return right({
    id: String(id),
    nombre,
    direccion,
    capacidad,
    bicisDisponibles,
    bicisAncladas,
    huecosLibres,
    disponibilidad: availability(bicisDisponibles, huecosLibres),
    operativa: !['INACTIVA', 'MANTENIMIENTO', 'FUERA_DE_SERVICIO'].includes(estado.toUpperCase()),
  });
}
