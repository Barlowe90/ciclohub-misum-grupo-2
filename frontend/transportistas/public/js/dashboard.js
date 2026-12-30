/*
 * Grafica de "Mis estaciones": Bicis disponibles y huecos libres de cada una.
 * Los datos salen de los atributos data-* de las tarjetas en dashboard/index.hbs.
 */
(function () {
  const canvas = document.getElementById("stations-chart");
  if (!canvas) return;

  const cards = Array.from(document.querySelectorAll(".station-card"));
  const values = (key) => cards.map((card) => Number(card.dataset[key]));
  const bar = { maxBarThickness: 24, borderRadius: 4 };
  const axis = { stacked: true, grid: { display: false }, ticks: { precision: 0 } };

  canvas.parentElement.style.height = `${80 + cards.length * 40}px`;

  Chart.defaults.color = "#7a808c";
  new Chart(canvas, {
    type: "bar",
    data: {
      labels: cards.map((card) => card.dataset.nombre),
      datasets: [
        { ...bar, label: "Bicis disponibles", data: values("bicis"), backgroundColor: "#2f8f62" },
        { ...bar, label: "Huecos libres", data: values("huecos"), backgroundColor: "#b8bec9" },
      ],
    },
    options: {
      indexAxis: "y",
      maintainAspectRatio: false,
      interaction: { mode: "index", axis: "y", intersect: false },
      scales: { x: axis, y: axis },
    },
  });
})();
