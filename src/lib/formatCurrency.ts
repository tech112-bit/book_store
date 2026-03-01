const DEFAULT_MMK_RATE = 1000;

export function formatCurrency(value: number, rate = DEFAULT_MMK_RATE) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const amount = Math.round(safeValue * rate);
  return `MMK ${amount.toLocaleString("en-US")}`;
}
