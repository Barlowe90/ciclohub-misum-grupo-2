/**
 * @jest-environment jsdom
 */

import '@testing-library/jest-dom';
import hbs from 'hbs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerHelpers } from '../../common/hbs-helpers';
import { StationWithSubscription } from '../../stations/stations.types';

describe('SCRUM-190 - Interfaz de consulta de estaciones', () => {
  registerHelpers();

  const template = hbs.handlebars.compile(
    readFileSync(join(process.cwd(), 'src/views/stations/index.hbs'), 'utf8'),
  );

  const script = readFileSync(join(process.cwd(), 'public/js/stations.js'), 'utf8');

  const carmen: StationWithSubscription = {
    id: '1',
    nombre: 'Estación del Carmen',
    direccion: 'Plaza Industria',
    capacidad: 10,
    bicisDisponibles: 3,
    bicisAncladas: 4,
    huecosLibres: 6,
    disponibilidad: 'DISPONIBLE',
    operativa: true,
    subscribed: true,
  };

  const campus: StationWithSubscription = {
    ...carmen,
    id: '2',
    nombre: 'Campus de Espinardo',
    direccion: 'Avenida Universidad',
    bicisDisponibles: 0,
    bicisAncladas: 0,
    huecosLibres: 10,
    disponibilidad: 'SIN_BICIS',
    subscribed: false,
  };

  const granVia: StationWithSubscription = {
    ...carmen,
    id: '3',
    nombre: 'Gran Vía',
    direccion: 'Calle Salzillo',
    bicisDisponibles: 10,
    bicisAncladas: 10,
    huecosLibres: 0,
    disponibilidad: 'SIN_HUECOS',
  };

  function render(stations = [carmen, campus, granVia], error: string | null = null) {
    document.body.innerHTML = template({
      stations,
      subscribedCount: stations.filter((station) => station.subscribed).length,
      error,
    });

    const elemento = document.createElement('script');
    elemento.textContent = script;
    document.body.appendChild(elemento);
  }

  function buscar(texto: string) {
    const input = document.querySelector<HTMLInputElement>('#station-search')!;
    input.value = texto;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function filtrar(filtro: string) {
    document.querySelector<HTMLButtonElement>(`[data-filter="${filtro}"]`)!.click();
  }

  function estacionesVisibles() {
    return Array.from(
      document.querySelectorAll<HTMLElement>('.station-card:not([hidden])'),
      (card) => card.dataset.stationId,
    );
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('muestra las estaciones, sus inscripciones y su disponibilidad', () => {
    render();

    expect(estacionesVisibles()).toEqual(['1', '2', '3']);
    expect(document.querySelector('#subscribed-count')).toHaveTextContent('2');

    const inscrita = document.querySelector('[data-station-id="1"]');
    const noInscrita = document.querySelector('[data-station-id="2"]');
    const llena = document.querySelector('[data-station-id="3"]');

    expect(inscrita).toHaveAttribute('data-subscribed', 'true');
    expect(inscrita?.querySelector('footer')).toHaveTextContent('Inscrito');
    expect(inscrita?.querySelector('.badge-success')).toHaveTextContent('Bicis y huecos');
    expect(noInscrita).toHaveAttribute('data-subscribed', 'false');
    expect(noInscrita?.querySelector('button')).toBeVisible();
    expect(noInscrita?.querySelector('.badge-warning')).toHaveTextContent('Sin bicicletas');
    expect(llena?.querySelector('.badge-error')).toHaveTextContent('Sin huecos');
    expect(document.querySelector('#no-results')).toHaveClass('hidden');
  });

  it('busca por el nombre de la estación', () => {
    render();
    buscar('Campus');

    expect(estacionesVisibles()).toEqual(['2']);
    expect(document.querySelector('#no-results')).toHaveClass('hidden');
  });

  it('busca por la dirección', () => {
    render();
    buscar('Industria');

    expect(estacionesVisibles()).toEqual(['1']);
  });

  it.each(['ESTACION DEL CARMEN', 'estacion del carmen', '  Estación del Carmen  '])(
    'normaliza una búsqueda: %s',
    (texto) => {
      render();
      buscar(texto);

      expect(estacionesVisibles()).toEqual(['1']);
    },
  );

  it('informa cuando la búsqueda no tiene resultados', () => {
    render();
    buscar('estación inexistente');

    expect(estacionesVisibles()).toEqual([]);
    expect(document.querySelector('#no-results')).not.toHaveClass('hidden');
    expect(document.querySelector('#no-results')).toHaveTextContent(
      'No hay estaciones que coincidan con la búsqueda.',
    );
  });

  it('recupera todas las estaciones al limpiar la búsqueda', () => {
    render();
    buscar('inexistente');
    buscar('');

    expect(estacionesVisibles()).toEqual(['1', '2', '3']);
    expect(document.querySelector('#no-results')).toHaveClass('hidden');
  });

  it.each([
    ['all', ['1', '2', '3']],
    ['subscribed', ['1', '3']],
    ['empty', ['2']],
    ['full', ['3']],
  ])('aplica el filtro %s', (filtro, esperadas) => {
    render();
    filtrar(filtro);

    expect(estacionesVisibles()).toEqual(esperadas);
    expect(document.querySelector(`[data-filter="${filtro}"]`)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.querySelectorAll('[data-filter][aria-pressed="true"]')).toHaveLength(1);
  });

  it('combina la búsqueda con el filtro de inscripciones', () => {
    render();
    filtrar('subscribed');
    buscar('Carmen');

    expect(estacionesVisibles()).toEqual(['1']);
    expect(document.querySelector('#no-results')).toHaveClass('hidden');

    buscar('Campus');

    expect(estacionesVisibles()).toEqual([]);
    expect(document.querySelector('#no-results')).not.toHaveClass('hidden');
  });

  it('restablece el filtro Todas sin borrar la búsqueda', () => {
    render();
    filtrar('subscribed');
    buscar('Campus');

    expect(estacionesVisibles()).toEqual([]);

    filtrar('all');

    expect(estacionesVisibles()).toEqual(['2']);
    expect(document.querySelector('[data-filter="subscribed"]')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(document.querySelector('[data-filter="all"]')).toHaveClass('btn-active');
  });

  it('muestra un mensaje cuando no hay estaciones disponibles', () => {
    render([]);

    expect(estacionesVisibles()).toEqual([]);
    expect(document.querySelector('#subscribed-count')).toHaveTextContent('0');
    expect(document.body).toHaveTextContent('No hay estaciones disponibles.');
  });

  it('muestra un error cuando falla la API', () => {
    render([], 'No se puede conectar con CicloHub.');

    expect(document.querySelector('[role="alert"]')).toHaveTextContent(
      'No se puede conectar con CicloHub.',
    );
    expect(document.querySelector('#station-list')).not.toBeInTheDocument();
    expect(document.querySelector('#station-search')).not.toBeInTheDocument();
  });

  describe('SCRUM-191 y SCRUM-192 - Inscripción y desinscripción', () => {
    async function pulsarBoton(stationId: string, api: jest.Mock) {
      const toast = jest.fn();
      Object.assign(window, { api, toast });
      render();

      const tarjeta = document.querySelector(`[data-station-id="${stationId}"]`)!;
      tarjeta.querySelector('button')!.click();
      await new Promise((resolve) => setTimeout(resolve));

      return { tarjeta, toast };
    }

    it('marca la estación como inscrita y lo confirma', async () => {
      const api = jest.fn().mockResolvedValue({});

      const { tarjeta, toast } = await pulsarBoton('2', api);

      expect(api).toHaveBeenCalledWith('/estaciones/2/inscripcion', { method: 'POST' });
      expect(tarjeta.querySelector('.subscribed-flag')).not.toHaveClass('hidden');
      expect(tarjeta.querySelector('button')).toHaveTextContent('Desinscribirse');
      expect(document.querySelector('#subscribed-count')).toHaveTextContent('3');
      expect(toast).toHaveBeenCalledWith('Inscrito en Campus de Espinardo');
    });

    it('marca la estación como no inscrita y lo confirma', async () => {
      const api = jest.fn().mockResolvedValue({});

      const { tarjeta, toast } = await pulsarBoton('1', api);

      expect(api).toHaveBeenCalledWith('/estaciones/1/inscripcion', { method: 'DELETE' });
      expect(tarjeta.querySelector('.subscribed-flag')).toHaveClass('hidden');
      expect(tarjeta.querySelector('button')).toHaveTextContent('Inscribirse');
      expect(document.querySelector('#subscribed-count')).toHaveTextContent('1');
      expect(toast).toHaveBeenCalledWith('Te has dado de baja de Estación del Carmen');
    });

    it('muestra el error y conserva la inscripción', async () => {
      const api = jest.fn().mockRejectedValue(new Error('No se ha podido guardar.'));

      const { tarjeta, toast } = await pulsarBoton('1', api);

      expect(tarjeta.querySelector('button')).toHaveTextContent('Desinscribirse');
      expect(tarjeta.querySelector('button')).toBeEnabled();
      expect(toast).toHaveBeenCalledWith('No se ha podido guardar.', 'error');
    });
  });
});
