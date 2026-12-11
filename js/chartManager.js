// chartManager.js - Chart.js rendering wrapper.
let chartInstance = null;

export function renderBreakEvenChart(canvas, series) {
  if (!canvas || !series) return null;
  const ctx = canvas.getContext('2d');
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  const Chart = window.Chart;
  if (!Chart) return null;

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: series.labels,
      datasets: [
        {
          label: 'Receita Total',
          data: series.revenue,
          borderColor: '#1e3a8a',
          backgroundColor: 'rgba(30,58,138,0.1)',
          tension: 0.2,
          fill: false,
        },
        {
          label: 'Custo Total',
          data: series.cost,
          borderColor: '#dc2626',
          backgroundColor: 'rgba(220,38,38,0.1)',
          tension: 0.2,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'top' },
        tooltip: {
          callbacks: {
            label: (ctx) => ctx.dataset.label + ': ' + formatBRL(ctx.parsed.y),
          },
        },
      },
      scales: {
        x: { title: { display: true, text: 'Unidades vendidas' } },
        y: {
          title: { display: true, text: 'R$' },
          ticks: { callback: (v) => formatBRL(v) },
        },
      },
    },
  });
  return chartInstance;
}

function formatBRL(value) {
  try {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  } catch (e) {
    return 'R$ ' + value;
  }
}

export function destroyChart() {
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
}
