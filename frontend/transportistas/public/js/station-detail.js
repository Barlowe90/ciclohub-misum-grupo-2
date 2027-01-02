/*
 * Detalle de estacion: recogida de bicicletas.
 * Patron de delegacion de eventos: un solo listener en document, asi sigue
 * funcionando cuando se vuelve a pintar #station-detail tras cada operacion.
 */
(function () {
  if (!document.getElementById('station-detail')) return;

  // Vuelve a pedir la pagina y sustituye el detalle: listas, contadores y operaciones.
  async function refresh() {
    try {
      const response = await fetch(window.location.href);
      if (!response.ok) return false;
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const updated = page.getElementById('station-detail');
      if (!updated) return false;
      document.getElementById('station-detail').replaceWith(updated);
      return true;
    } catch {
      return false;
    }
  }

  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action="collect"]');
    if (!button) return;
    const { stationId } = button.closest('[data-station-id]').dataset;
    const { bicycleId } = button.closest('[data-bicycle-id]').dataset;

    button.disabled = true;
    try {
      await window.api(
        `/estaciones/${encodeURIComponent(stationId)}/bicicletas/${encodeURIComponent(bicycleId)}/recogida`,
        { method: 'POST' },
      );
      window.toast(`Has recogido la bicicleta ${bicycleId}`);
      if (!(await refresh())) window.location.reload();
    } catch (error) {
      window.toast(error.message, 'error');
      await refresh();
      button.disabled = false;
    }
  });
})();
