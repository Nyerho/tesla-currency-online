const dayMs = 24 * 60 * 60 * 1000;

function asDate(value) {
  if (!value) return new Date();
  if (typeof value.toDate === 'function') return value.toDate();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function accruedInvestment(investment, now = new Date()) {
  const principal = Number(investment.principal ?? investment.amount ?? 0);
  const currentValue = Number(investment.currentValue ?? principal);
  const dailyRate = Number(investment.dailyRate ?? ((Number(investment.expectedReturn ?? 0) / 100) / 365));
  const lastAccruedAt = asDate(investment.lastAccruedAt || investment.startDate || investment.createdAt);
  const elapsedDays = Math.max(0, Math.floor((asDate(now).getTime() - lastAccruedAt.getTime()) / dayMs));
  const compoundedValue = dailyRate > -1 ? currentValue * Math.pow(1 + dailyRate, elapsedDays) : currentValue;
  return { principal, currentValue: compoundedValue, accruedProfit: compoundedValue - principal, dailyRate, elapsedDays, lastAccruedAt: asDate(now) };
}

export function investmentPatch(investment, now = new Date()) {
  const result = accruedInvestment(investment, now);
  return { currentValue: result.currentValue, accruedProfit: result.accruedProfit, dailyRate: result.dailyRate, lastAccruedAt: result.lastAccruedAt };
}
