/* Utilidades comunes a todas las paginas. */
(function () {
  const root = document.documentElement;

  // Delegacion de eventos global: un solo listener para todos los botones con data-action.
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    if (button.dataset.action === "toggle-menu") {
      const menu = document.getElementById("mobile-menu");
      const open = menu.classList.toggle("hidden") === false;
      button.setAttribute("aria-expanded", String(open));
    }

    if (button.dataset.action === "toggle-theme") {
      const next = root.dataset.theme === "ciclovis-dark" ? "ciclovis" : "ciclovis-dark";
      root.dataset.theme = next;
      localStorage.setItem("theme", next);
    }
  });

  // Validacion nativa antes de enviar los formularios de registro.
  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (form.matches("[data-validate]") && !form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
    }
    const submit = form.querySelector('button[type="submit"]');
    if (!event.defaultPrevented && submit) {
      submit.classList.add("btn-disabled");
      submit.insertAdjacentHTML("afterbegin", '<span class="loading loading-spinner loading-xs"></span>');
    }
  });
})();
