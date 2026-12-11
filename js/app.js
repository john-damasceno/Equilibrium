import { calculate, chartSeries } from './financeEngine.js';
import { loadScenarios, saveScenario, getScenario, deleteScenario } from './storageManager.js';
import { renderBreakEvenChart } from './chartManager.js';

const moneyFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const fmt = (v) => moneyFmt.format(Number(v) || 0);

const els = {
  fixedCosts: document.getElementById('fixedCosts'),
  variableCost: document.getElementById('variableCost'),
  feePercent: document.getElementById('feePercent'),
  profitPercent: document.getElementById('profitPercent'),
  scenarioName: document.getElementById('scenarioName'),
  results: document.getElementById('results'),
  errorBox: document.getElementById('errorBox'),
  scenarioList: document.getElementById('scenarioList'),
  chartCanvas: document.getElementById('breakEvenChart'),
};

let debounceTimer = null;

function readInputs() {
  return {
    fixedCosts: els.fixedCosts?.value ?? '',
    variableCost: els.variableCost?.value ?? '',
    feePercent: els.feePercent?.value ?? '',
    profitPercent: els.profitPercent?.value ?? '',
  };
}

function showError(msg) {
  if (els.errorBox) {
    els.errorBox.textContent = msg;
    els.errorBox.classList.remove('hidden');
  }
  if (els.results) els.results.classList.add('hidden');
}

function clearError() {
  if (els.errorBox) {
    els.errorBox.textContent = '';
    els.errorBox.classList.add('hidden');
  }
  if (els.results) els.results.classList.remove('hidden');
}

function renderResults(r) {
  if (!els.results) return;
  els.results.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div class="p-3 rounded-lg bg-white/10">
        <p class="text-sm text-blue-100">Preco de Venda</p>
        <p class="text-xl font-bold">${fmt(r.sellingPrice)}</p>
      </div>
      <div class="p-3 rounded-lg bg-white/10">
        <p class="text-sm text-blue-100">Margem de Contribuicao</p>
        <p class="text-xl font-bold">${fmt(r.contributionMargin)}</p>
      </div>
      <div class="p-3 rounded-lg bg-white/10">
        <p class="text-sm text-blue-100">Ponto de Equilibrio (unid.)</p>
        <p class="text-xl font-bold">${r.breakEvenUnits}</p>
      </div>
      <div class="p-3 rounded-lg bg-white/10">
        <p class="text-sm text-blue-100">Ponto de Equilibrio (R$)</p>
        <p class="text-xl font-bold">${fmt(r.breakEvenRevenue)}</p>
      </div>
    </div>
  `;
}

function update() {
  const input = readInputs();
  const r = calculate(input);
  if (!r.ok) {
    showError(r.error.message);
    return;
  }
  clearError();
  renderResults(r);
  const series = chartSeries(r, r.breakEvenUnits * 2);
  renderBreakEvenChart(els.chartCanvas, series);
}

function debouncedUpdate() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(update, 250);
}

function renderScenarioList() {
  if (!els.scenarioList) return;
  const list = loadScenarios();
  els.scenarioList.innerHTML = '';
  if (list.length === 0) {
    els.scenarioList.innerHTML = '<p class="text-sm text-blue-200">Nenhum cenario salvo.</p>';
    return;
  }
  list.forEach((s) => {
    const div = document.createElement('div');
    div.className = 'flex items-center justify-between gap-2 p-2 rounded bg-white/10';
    div.innerHTML = `
      <span class="text-sm truncate">${escapeHtml(s.name)}</span>
      <div class="flex gap-1">
        <button data-load="${s.id}" class="px-2 py-1 text-xs rounded bg-blue-600 hover:bg-blue-500">Carregar</button>
        <button data-del="${s.id}" class="px-2 py-1 text-xs rounded bg-red-600 hover:bg-red-500">Excluir</button>
      </div>
    `;
    els.scenarioList.appendChild(div);
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function loadScenarioIntoForm(s) {
  if (!s) return;
  if (els.fixedCosts) els.fixedCosts.value = s.fixedCosts;
  if (els.variableCost) els.variableCost.value = s.variableCost;
  if (els.feePercent) els.feePercent.value = s.feePercent;
  if (els.profitPercent) els.profitPercent.value = s.profitPercent;
  if (els.scenarioName) els.scenarioName.value = s.name;
  update();
}

function handleSave() {
  const name = (els.scenarioName?.value || '').trim() || 'Cenario ' + new Date().toLocaleDateString('pt-BR');
  const input = readInputs();
  const r = calculate(input);
  if (!r.ok) { showError(r.error.message); return; }
  saveScenario({ name, ...input });
  renderScenarioList();
}

function handleListClick(e) {
  const target = e.target;
  const loadId = target?.getAttribute?.('data-load');
  const delId = target?.getAttribute?.('data-del');
  if (loadId) {
    const s = getScenario(loadId);
    loadScenarioIntoForm(s);
  } else if (delId) {
    deleteScenario(delId);
    renderScenarioList();
  }
}

function init() {
  ['input', 'change'].forEach((ev) => {
    Object.values(els).forEach((el) => {
      if (el && el.addEventListener && el.tagName === 'INPUT') el.addEventListener(ev, debouncedUpdate);
    });
  });
  document.getElementById('saveScenarioBtn')?.addEventListener('click', handleSave);
  document.getElementById('scenarioList')?.addEventListener('click', handleListClick);
  renderScenarioList();
  update();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
