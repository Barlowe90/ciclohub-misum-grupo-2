import hbs from 'hbs';

export function registerHelpers(): void {
  hbs.registerHelper('eq', (a: unknown, b: unknown) => a === b);
  hbs.registerHelper('year', () => new Date().getFullYear());
  hbs.registerHelper('initial', (value?: string) => (value ?? '?').trim().charAt(0).toUpperCase());
  hbs.registerHelper('bikeStatus', (estado: string) => BIKE_LABELS[estado] ?? estado);
  hbs.registerHelper(
    'availabilityLabel',
    (value: string) => AVAILABILITY_LABELS[value]?.label ?? value,
  );

  hbs.registerHelper(
    'availabilityBadge',
    (value: string) => AVAILABILITY_LABELS[value]?.badge ?? 'badge-ghost',
  );
}

const AVAILABILITY_LABELS: Record<string, { label: string; badge: string }> = {
  DISPONIBLE: {
    label: 'Bicis y huecos',
    badge: 'badge-success',
  },
  SIN_BICIS: {
    label: 'Sin bicicletas',
    badge: 'badge-warning',
  },
  SIN_HUECOS: {
    label: 'Sin huecos',
    badge: 'badge-error',
  },
};

const BIKE_LABELS: Record<string, string> = {
  DISPONIBLE: 'Disponible',
  AVERIADA: 'Averiada',
  EN_TRANSITO: 'En tránsito',
};
