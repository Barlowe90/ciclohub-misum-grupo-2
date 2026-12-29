/**
 * @jest-environment jsdom
 */

import '@testing-library/jest-dom';
import hbs from 'hbs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerHelpers } from '../../common/hbs-helpers';

const VACIA = {
  id: '1',
  nombre: 'Campus',
  bicisDisponibles: 0,
  huecosLibres: 10,
  disponibilidad: 'SIN_BICIS',
};

const LLENA = {
  id: '2',
  nombre: 'Gran Vía',
  bicisDisponibles: 8,
  huecosLibres: 0,
  disponibilidad: 'SIN_HUECOS',
};

describe('SCRUM-193 - Consulta de estaciones inscritas', () => {
  registerHelpers();

  const template = hbs.handlebars.compile(
    readFileSync(join(process.cwd(), 'src/views/dashboard/index.hbs'), 'utf8'),
  );

  it.each([
    ['vacía', VACIA, 'Sin bicicletas', '0 bicis disponibles · 10 huecos libres'],
    ['llena', LLENA, 'Sin huecos', '8 bicis disponibles · 0 huecos libres'],
  ])('muestra una estación %s y enlaza a su detalle', (_caso, station, etiqueta, datos) => {
    document.body.innerHTML = template({ stations: [station] });

    const tarjeta = document.querySelector('.station-card');
    expect(tarjeta).toHaveTextContent(etiqueta);
    expect(tarjeta).toHaveTextContent(datos);
    expect(tarjeta?.querySelector('a')).toHaveAttribute('href', `/estaciones/${station.id}`);
  });

  it('indica que no hay estaciones inscritas', () => {
    document.body.innerHTML = template({ stations: [] });

    expect(document.body).toHaveTextContent('Todavía no estás inscrito en ninguna estación.');
  });

  it('dibuja la gráfica con las bicis y los huecos de cada estación', () => {
    const Chart = Object.assign(jest.fn(), { defaults: {} });
    Object.assign(window, { Chart });
    document.body.innerHTML = template({ stations: [VACIA, LLENA] });

    const script = document.createElement('script');
    script.textContent = readFileSync(join(process.cwd(), 'public/js/dashboard.js'), 'utf8');
    document.body.appendChild(script);

    expect(Chart).toHaveBeenCalledWith(
      document.querySelector('#stations-chart'),
      expect.objectContaining({
        data: {
          labels: ['Campus', 'Gran Vía'],
          datasets: [
            expect.objectContaining({ label: 'Bicis disponibles', data: [0, 8] }),
            expect.objectContaining({ label: 'Huecos libres', data: [10, 0] }),
          ],
        },
      }),
    );
  });
});
