export type PeriodFilter = "todos" | "semana" | "mes" | "ano";

export function filterByPeriod<T extends { createdAt: string }>(
  items: T[],
  period: PeriodFilter,
  reference: Date
): T[] {
  if (period === "todos") return items;

  const limitDate = new Date(reference);
  if (period === "semana") limitDate.setDate(limitDate.getDate() - 7);
  if (period === "mes") limitDate.setMonth(limitDate.getMonth() - 1);
  if (period === "ano") limitDate.setFullYear(limitDate.getFullYear() - 1);

  return items.filter(
    (item) => new Date(item.createdAt).getTime() >= limitDate.getTime()
  );
}
