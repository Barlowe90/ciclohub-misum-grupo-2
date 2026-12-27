/*
 * Listado de estaciones.
 * Patron de delegacion de eventos: en lugar de un listener por tarjeta/boton,
 * hay UN listener en el contenedor #station-list y otro en #station-filters.
 * Asi funciona aunque las tarjetas se re-pinten o cambien sus botones.
 */
(function () {
  const list = document.getElementById('station-list');
  const filters = document.getElementById('station-filters');
  const search = document.getElementById('station-search');
  const noResults = document.getElementById('no-results');
  const counter = document.getElementById('subscribed-count');
  if (!list) return;

  let activeFilter = 'all';

  const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function applyFilters() {
    const query = normalize(search.value.trim());
    let visible = 0;
    for (const card of list.children) {
      const matchesText = normalize(card.dataset.search).includes(query);
      const matchesFilter =
        activeFilter === 'all' ||
        (activeFilter === 'subscribed' && card.dataset.subscribed === 'true') ||
        (activeFilter === 'empty' && card.dataset.availability === 'SIN_BICIS') ||
        (activeFilter === 'full' && card.dataset.availability === 'SIN_HUECOS');
      card.hidden = !(matchesText && matchesFilter);
      if (!card.hidden) visible++;
    }
    noResults.classList.toggle('hidden', visible > 0);
  }

  function renderSubscription(card, subscribed) {
    card.dataset.subscribed = String(subscribed);
    card.querySelector('.subscribed-flag').classList.toggle('hidden', !subscribed);
    const button = card.querySelector('[data-action="subscribe"], [data-action="unsubscribe"]');
    button.dataset.action = subscribed ? 'unsubscribe' : 'subscribe';
    button.textContent = subscribed ? 'Desinscribirse' : 'Inscribirse';
    button.className = subscribed ? 'btn btn-outline btn-sm' : 'btn btn-primary btn-sm';
    button.classList.toggle('hidden', subscribed); 
    counter.textContent = list.querySelectorAll('[data-subscribed="true"]').length;
  }

  // Busqueda (evento input delegado en el formulario).
  filters.addEventListener('input', (event) => {
    if (event.target === search) applyFilters();
  });

  // Botones de filtro (click delegado en el formulario).
  filters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    activeFilter = button.dataset.filter;
    for (const item of filters.querySelectorAll('[data-filter]')) {
      const active = item === button;
      item.classList.toggle('btn-active', active);
      item.setAttribute('aria-pressed', String(active));
    }
    applyFilters();
  });

  // Inscripcion / desinscripcion (click delegado en la lista).
  list.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action="subscribe"], [data-action="unsubscribe"]');
    if (!button) return;
    const card = button.closest('[data-station-id]');
    const subscribe = button.dataset.action === 'subscribe';
    const name = card.querySelector('.card-title').textContent;

    button.disabled = true;
    try {
      await window.api(`/estaciones/${card.dataset.stationId}/inscripcion`, {
        method: subscribe ? 'POST' : 'DELETE',
      });
      renderSubscription(card, subscribe);
      window.toast(subscribe ? `Inscrito en ${name}` : `Te has dado de baja de ${name}`);
      applyFilters();
    } catch (error) {
      window.toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });
})();
