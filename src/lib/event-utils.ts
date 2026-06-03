import type { AppEvent, Meta, Product, Supplier, Task } from "@/lib/model";

export type EventStatus = "futuro" | "em_andamento" | "concluido";

export function compareISO(a: string, b: string) {
  return a.localeCompare(b);
}

export function isDateInRange(iso: string, startISO: string, endISO: string) {
  const start = startISO <= endISO ? startISO : endISO;
  const end = startISO <= endISO ? endISO : startISO;
  return iso >= start && iso <= end;
}

export function normalizeRange(startISO: string, endISO: string) {
  if (startISO <= endISO) return { startISO, endISO };
  return { startISO: endISO, endISO: startISO };
}

/** Duração inclusiva em dias (10/08 a 12/08 = 3 dias). */
export function computeEventDurationDays(dataInicioISO: string, dataFimISO: string) {
  const { startISO, endISO } = normalizeRange(dataInicioISO, dataFimISO);
  if (!startISO || !endISO) return 1;
  const start = new Date(`${startISO}T00:00:00`);
  const end = new Date(`${endISO}T00:00:00`);
  const diffMs = end.getTime() - start.getTime();
  return Math.max(1, Math.floor(diffMs / MS_PER_DAY) + 1);
}

export function formatEventDurationDays(days: number) {
  const value = Math.max(1, Math.round(days));
  if (value === 1) return "1 dia";
  return `${value} dias`;
}

/** Período de preparação: do início até a data limite (dia do limite não conta). */
export function computePreparationPeriodDays(
  preparacaoInicioISO: string,
  preparacaoLimiteISO: string
) {
  const { startISO, endISO } = normalizeRange(preparacaoInicioISO, preparacaoLimiteISO);
  if (!startISO || !endISO) return 0;
  const start = new Date(`${startISO}T00:00:00`);
  const end = new Date(`${endISO}T00:00:00`);
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / MS_PER_DAY));
}

export function formatPreparationPeriodDays(days: number) {
  const value = Math.max(0, Math.round(days));
  if (value === 1) return "1 dia de preparação";
  return `${value} dias de preparação`;
}

export function formatISODatePtBR(iso: string) {
  if (!iso) return "—";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("pt-BR");
}

export function formatEventDateRange(dataInicioISO: string, dataFimISO: string) {
  const { startISO, endISO } = normalizeRange(dataInicioISO, dataFimISO);
  return `${formatISODatePtBR(startISO)} até ${formatISODatePtBR(endISO)}`;
}

export function formatPreparationDateRange(
  preparacaoInicioISO: string,
  preparacaoLimiteISO: string
) {
  const { startISO, endISO } = normalizeRange(preparacaoInicioISO, preparacaoLimiteISO);
  return `${formatISODatePtBR(startISO)} até ${formatISODatePtBR(endISO)}`;
}

export function getPreparationLimitISO(event: AppEvent) {
  return event.preparacaoLimiteISO || event.dataInicioISO;
}

export function getPreparationStartISO(event: AppEvent) {
  return event.preparacaoInicioISO || getPreparationLimitISO(event);
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function millisecondsToDays(ms: number) {
  return Math.max(0, Math.round(ms / MS_PER_DAY));
}

export function formatDaysCount(days: number) {
  const value = Math.max(0, Math.round(days));
  if (value === 1) return "1 dia";
  return `${value} dias`;
}

/** Dias até a data limite da preparação (início do evento). */
export function getDaysUntilEventStart(event: AppEvent, reference: Date = new Date()) {
  const limitISO = getPreparationLimitISO(event);
  const limitDate = new Date(`${limitISO}T00:00:00`);
  const currentDate = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  return millisecondsToDays(limitDate.getTime() - currentDate.getTime());
}

/** @deprecated Use getDaysUntilEventStart para preparação; mantido para compatibilidade. */
export function getDaysRemainingFromEvent(event: AppEvent, reference: Date = new Date()) {
  return getDaysUntilEventStart(event, reference);
}

export const PREPARATION_MILESTONE_DAYS = [60, 30, 15, 7, 1] as const;

export type PreparationMilestone = {
  label: string;
  daysBefore: number;
  dateISO: string;
};

export function subtractDaysISO(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() - days);
  return toISODate(date);
}

export function buildPreparationMilestones(preparationLimitISO: string): PreparationMilestone[] {
  if (!preparationLimitISO) return [];
  return PREPARATION_MILESTONE_DAYS.map((daysBefore) => ({
    label: `D-${daysBefore}`,
    daysBefore,
    dateISO: subtractDaysISO(preparationLimitISO, daysBefore),
  }));
}

export function formatPreparationMilestoneDate(dateISO: string) {
  return new Date(`${dateISO}T00:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDaysRemaining(days: number) {
  const value = Math.max(0, Math.round(days));
  if (value === 1) return "1 dia restante";
  return `${value} dias restantes`;
}

export function formatEventDate(dateISO: string) {
  const date = new Date(`${dateISO}T00:00:00`);
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
}

export function formatEventStatus(status: EventStatus) {
  if (status === "futuro") return "Futuro";
  if (status === "em_andamento") return "Em andamento";
  return "Concluído";
}

export function getEventStatus(event: AppEvent, reference: Date = new Date()): EventStatus {
  const todayISO = toISODate(reference);
  const { startISO, endISO } = normalizeRange(event.dataInicioISO, event.dataFimISO);
  if (todayISO < startISO) return "futuro";
  if (todayISO > endISO) return "concluido";
  return "em_andamento";
}

export function getEventTaskProgress(tasks: Task[], event: AppEvent | null): number {
  if (!event) return 0;
  const eventTasks = getTasksForEvent(tasks, event);
  if (eventTasks.length === 0) return 0;
  const completed = eventTasks.filter((task) => task.status === "completed").length;
  return Math.round((completed / eventTasks.length) * 100);
}

export function isTaskOverdue(task: Task, referenceMs: number = Date.now()) {
  if (task.status === "completed") return false;
  if (!task.diaISO || !task.hora) return false;
  const taskDate = new Date(`${task.diaISO}T${task.hora}:00`);
  return taskDate.getTime() < referenceMs;
}

export function getTasksForEvent(tasks: Task[], event: AppEvent | null): Task[] {
  if (!event) return [];
  return tasks.filter(
    (task) =>
      task.eventId === event.id ||
      (!task.eventId &&
        Boolean(task.diaISO) &&
        isDateInRange(task.diaISO, event.dataInicioISO, event.dataFimISO))
  );
}

export function getProductsForEvent(products: Product[], eventId: string | null): Product[] {
  if (!eventId) return [];
  return products.filter((product) => product.eventId === eventId);
}

export function getMetasForEvent(metas: Meta[], eventId: string | null): Meta[] {
  if (!eventId) return [];
  return metas.filter((meta) => meta.eventId === eventId);
}

/** Fornecedores vinculados indiretamente ao evento via produtos produzidos. */
export function getSuppliersForEvent(
  products: Product[],
  suppliers: Supplier[],
  eventId: string | null
): Supplier[] {
  if (!eventId) return [];
  const supplierIds = new Set(
    products
      .filter((product) => product.eventId === eventId && product.supplierId)
      .map((product) => product.supplierId as string)
  );
  return suppliers.filter((supplier) => supplierIds.has(supplier.id));
}

export function sortSuppliersByRating(suppliers: Supplier[]): Supplier[] {
  return [...suppliers].sort((a, b) => b.avaliacao - a.avaliacao);
}

export function getPrimaryEvent(events: AppEvent[], reference: Date = new Date()): AppEvent | null {
  if (events.length === 0) return null;
  const todayISO = toISODate(reference);
  const upcoming = events
    .filter((event) => event.dataFimISO >= todayISO)
    .sort((a, b) => compareISO(a.dataFimISO, b.dataFimISO));
  if (upcoming.length > 0) return upcoming[0];
  return [...events].sort((a, b) => compareISO(b.dataFimISO, a.dataFimISO))[0];
}

export function getEventsForDay(iso: string, events: AppEvent[]) {
  return events.filter((event) => isDateInRange(iso, event.dataInicioISO, event.dataFimISO));
}

export type DayEventStyle = {
  inRange: boolean;
  isStart: boolean;
  isEnd: boolean;
  event: AppEvent;
};

export function getDayEventStyles(iso: string, events: AppEvent[]): DayEventStyle[] {
  return events
    .filter((event) => isDateInRange(iso, event.dataInicioISO, event.dataFimISO))
    .map((event) => {
      const { startISO, endISO } = normalizeRange(event.dataInicioISO, event.dataFimISO);
      return {
        inRange: true,
        isStart: iso === startISO,
        isEnd: iso === endISO,
        event,
      };
    });
}

export function buildMonthGrid(reference: Date) {
  const year = reference.getFullYear();
  const month = reference.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startWeekday = firstDay.getDay();
  const totalDays = lastDay.getDate();
  const cells: Array<{ day: number | null; iso: string | null }> = [];

  for (let i = 0; i < startWeekday; i += 1) cells.push({ day: null, iso: null });
  for (let d = 1; d <= totalDays; d += 1) {
    const date = new Date(year, month, d);
    cells.push({
      day: d,
      iso: new Date(date.getTime() - date.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10),
    });
  }
  while (cells.length % 7 !== 0) cells.push({ day: null, iso: null });
  return cells;
}

export function toISODate(date: Date) {
  const local = new Date(date);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
}
