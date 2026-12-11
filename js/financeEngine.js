// financeEngine.js - pure financial math. No DOM, no Chart.js, no side effects.
export const MONEY_SCALE = 100;

export function toCents(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * MONEY_SCALE);
}

export function fromCents(cents) {
  return (Number(cents) || 0) / MONEY_SCALE;
}

export function roundMoney(value) {
  return Math.round((Number(value) || 0) * MONEY_SCALE) / MONEY_SCALE;
}

export function normalizeInput(value) {
  if (value === '' || value === null || value === undefined) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export class PricingError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PricingError';
    this.code = code;
  }
}

/**
 * Calculate pricing and break-even.
 * @param {Object} input
 * @param {number} input.fixedCosts
 * @param {number} input.variableCost
 * @param {number} input.feePercent
 * @param {number} input.profitPercent
 * @returns {{ok:true, sellingPrice:number, contributionMargin:number, breakEvenUnits:number, breakEvenRevenue:number, feeValue:number, totalPercent:number} | {ok:false, error:{code:string,message:string}}}
 */
export function calculate(input) {
  const fixedCosts = normalizeInput(input?.fixedCosts);
  const variableCost = normalizeInput(input?.variableCost);
  const feePercent = normalizeInput(input?.feePercent);
  const profitPercent = normalizeInput(input?.profitPercent);

  if (fixedCosts < 0) return fail('NEGATIVE_FIXED', 'Custos fixos nao podem ser negativos.');
  if (variableCost < 0) return fail('NEGATIVE_VARIABLE', 'Custo variavel nao pode ser negativo.');
  if (feePercent < 0) return fail('NEGATIVE_FEE', 'Taxas nao podem ser negativas.');
  if (profitPercent < 0) return fail('NEGATIVE_PROFIT', 'Margem de lucro nao pode ser negativa.');

  const totalPercent = feePercent + profitPercent;
  if (totalPercent >= 100) {
    return fail('PERCENT_OVERFLOW', 'A soma de taxas e margem de lucro deve ser menor que 100%.');
  }

  const factor = 1 - totalPercent / 100;
  if (factor <= 0) return fail('ZERO_FACTOR', 'Fator divisor invalido.');

  // Work in cents for money to avoid float drift.
  const variableCents = toCents(variableCost);
  const sellingCents = Math.round(variableCents / factor);
  const sellingPrice = fromCents(sellingCents);

  const feeValue = roundMoney(sellingPrice * (feePercent / 100));
  const contributionMargin = roundMoney(sellingPrice - variableCost - feeValue);

  if (contributionMargin <= 0) {
    return fail('NO_CONTRIBUTION', 'Margem de contribuicao invalida (<= 0).');
  }

  const fixedCents = toCents(fixedCosts);
  const cmCents = toCents(contributionMargin);
  if (cmCents === 0) return fail('ZERO_CM', 'Divisao por zero na margem de contribuicao.');
  const breakEvenUnits = Math.ceil(fixedCents / cmCents);
  const breakEvenRevenue = roundMoney(breakEvenUnits * sellingPrice);

  return {
    ok: true,
    sellingPrice,
    contributionMargin,
    breakEvenUnits,
    breakEvenRevenue,
    feeValue,
    totalPercent,
    fixedCosts,
    variableCost,
    feePercent,
    profitPercent,
  };
}

function fail(code, message) {
  return { ok: false, error: { code, message } };
}

export function chartSeries(result, maxUnits) {
  if (!result || !result.ok) return null;
  const { sellingPrice, variableCost, fixedCosts } = result;
  const limit = Math.max(1, Math.ceil(maxUnits || result.breakEvenUnits * 2 || 10));
  const labels = [];
  const revenue = [];
  const cost = [];
  for (let u = 0; u <= limit; u++) {
    labels.push(u);
    revenue.push(roundMoney(u * sellingPrice));
    cost.push(roundMoney(fixedCosts + u * variableCost));
  }
  return { labels, revenue, cost, limit };
}
