import hbs from 'hbs';

export function registerHelpers(): void {
  hbs.registerHelper('eq', (a: unknown, b: unknown) => a === b);
  hbs.registerHelper('year', () => new Date().getFullYear());
  hbs.registerHelper('initial', (value?: string) => (value ?? '?').trim().charAt(0).toUpperCase());
}
