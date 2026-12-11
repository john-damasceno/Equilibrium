// storageManager.js - scenario persistence in localStorage.
const STORAGE_KEY = 'equilibrium_scenarios';

export function loadScenarios() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function saveScenario(scenario) {
  const list = loadScenarios();
  const id = scenario.id || ('scn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
  const item = {
    id,
    name: String(scenario.name || 'Cenario').trim() || 'Cenario',
    fixedCosts: Number(scenario.fixedCosts) || 0,
    variableCost: Number(scenario.variableCost) || 0,
    feePercent: Number(scenario.feePercent) || 0,
    profitPercent: Number(scenario.profitPercent) || 0,
    createdAt: scenario.createdAt || new Date().toISOString(),
  };
  const idx = list.findIndex((s) => s.id === id);
  if (idx >= 0) list[idx] = item; else list.unshift(item);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return item;
}

export function getScenario(id) {
  return loadScenarios().find((s) => s.id === id) || null;
}

export function deleteScenario(id) {
  const list = loadScenarios().filter((s) => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return list;
}

export function clearScenarios() {
  localStorage.removeItem(STORAGE_KEY);
}
