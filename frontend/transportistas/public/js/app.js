/* Utilidades comunes a todas las paginas. */
(function () {
  const root = document.documentElement;

  // Delegacion de eventos global: un solo listener para todos los botones con data-action.
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    if (button.dataset.action === "toggle-theme") {
      const next = root.dataset.theme === "ciclovis-dark" ? "ciclovis" : "ciclovis-dark";
      root.dataset.theme = next;
      localStorage.setItem("theme", next);
    }
  });
})();
