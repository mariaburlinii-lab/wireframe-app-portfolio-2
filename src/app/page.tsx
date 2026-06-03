"use client";

import { AppShell } from "@/components/layout/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EventCreateModal } from "@/components/event-create-modal";
import { EventSelector } from "@/components/event-selector";
import { useAppState } from "@/components/app-state";
import { cn } from "@/lib/utils";
import { getDayEventStyles, normalizeRange, toISODate } from "@/lib/event-utils";
import { useCallback, useMemo, useState } from "react";
import { getCategoryById } from "@/lib/categories";
import type { Task } from "@/lib/model";

type TaskFilter = "pending" | "completed" | "overdue";

function buildMonthGrid(reference: Date) {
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

export default function HomePage() {
  const {
    events,
    activeEventId,
    activeTasks,
    setActiveEventId,
    setTaskStatus,
    isTaskOverdue,
    taskLabels,
  } = useAppState();
  const [viewDate, setViewDate] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [activeFilter, setActiveFilter] = useState<TaskFilter>("pending");
  const [selectedDayISO, setSelectedDayISO] = useState<string | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const closeEventModal = useCallback(() => setEventModalOpen(false), []);

  const monthGrid = useMemo(() => buildMonthGrid(viewDate), [viewDate]);
  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => a.dataInicioISO.localeCompare(b.dataInicioISO)),
    [events]
  );
  const sortByDate = (a: Task, b: Task) =>
    new Date(`${a.diaISO}T${a.hora}:00`).getTime() -
    new Date(`${b.diaISO}T${b.hora}:00`).getTime();

  const pendingCount = activeTasks.filter((task) => task.status === "pending").length;
  const completedCount = activeTasks.filter((task) => task.status === "completed").length;
  const overdueCount = activeTasks.filter((task) => isTaskOverdue(task)).length;

  const checklist = useMemo(() => {
    if (selectedDayISO) {
      return activeTasks
        .filter((task) => task.diaISO === selectedDayISO)
        .sort(sortByDate);
    }
    const filtered =
      activeFilter === "pending"
        ? activeTasks.filter((task) => task.status === "pending")
        : activeFilter === "completed"
          ? activeTasks.filter((task) => task.status === "completed")
          : activeTasks.filter((task) => isTaskOverdue(task));
    return [...filtered].sort(sortByDate);
  }, [activeTasks, activeFilter, selectedDayISO, isTaskOverdue]);

  const emptyMessage = !activeEventId
    ? "Selecione um evento para ver tarefas."
    : selectedDayISO
      ? "Nenhuma tarefa neste dia."
      : activeFilter === "pending"
        ? "Nenhuma tarefa pendente."
        : activeFilter === "completed"
          ? "Nenhuma tarefa concluída."
          : "Nenhuma tarefa atrasada.";

  const tasksByDate = useMemo(() => {
    const map = new Map<string, number>();
    activeTasks.forEach((task) => {
      if (!task.diaISO) return;
      map.set(task.diaISO, (map.get(task.diaISO) ?? 0) + 1);
    });
    return map;
  }, [activeTasks]);

  const todayISO = toISODate(new Date());

  function goToPreviousMonth() {
    setViewDate((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1));
  }

  function goToNextMonth() {
    setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1));
  }

  function handleDayClick(iso: string | null) {
    if (!iso) return;
    setSelectedDayISO((current) => (current === iso ? null : iso));
  }

  function handleStatusFilter(filter: TaskFilter) {
    setSelectedDayISO(null);
    setActiveFilter(filter);
  }

  return (
    <AppShell title="Dashboard principal">
      <EventCreateModal open={eventModalOpen} onClose={closeEventModal} />
      <div className="grid h-[calc(100vh-150px)] grid-cols-12 gap-4">
        <Card className="col-span-3 p-4">
          <EventSelector size="large" className="mb-4" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {viewDate.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
          </p>
          <h3 className="mt-2 text-lg font-semibold">Calendário mensal</h3>
          <div className="mt-2 flex items-center justify-between text-sm">
            <button
              type="button"
              className="rounded border border-border px-2 py-1"
              onClick={goToPreviousMonth}
            >
              {"<"}
            </button>
            <span className="font-medium">
              {viewDate.toLocaleDateString("pt-BR", {
                month: "long",
                year: "numeric",
              })}
            </span>
            <button
              type="button"
              className="rounded border border-border px-2 py-1"
              onClick={goToNextMonth}
            >
              {">"}
            </button>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1 rounded-md border border-border p-2 text-xs">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
              <div key={day} className="py-1 text-center font-semibold text-muted-foreground">
                {day}
              </div>
            ))}
            {monthGrid.map((cell, index) => {
              if (!cell.iso) {
                return <div key={`blank-${index}`} className="h-8" aria-hidden />;
              }

              const isToday = cell.iso === todayISO;
              const isSelected = cell.iso === selectedDayISO;
              const hasTasks = (tasksByDate.get(cell.iso) ?? 0) > 0;
              const eventStyles = getDayEventStyles(cell.iso, events);
              const eventStyle = eventStyles[0];
              const hasEvent = Boolean(eventStyle);
              const eventBg = eventStyle
                ? eventStyle.isStart || eventStyle.isEnd
                  ? `${eventStyle.event.cor}55`
                  : `${eventStyle.event.cor}33`
                : undefined;

              return (
                <button
                  key={`${cell.iso}-${index}`}
                  type="button"
                  onClick={() => handleDayClick(cell.iso)}
                  className={cn(
                    "grid h-8 place-content-center rounded transition-colors",
                    "cursor-pointer hover:bg-secondary",
                    !hasEvent && isToday && !isSelected && "bg-primary text-white",
                    !hasEvent && isSelected && "bg-primary text-white ring-2 ring-primary/40",
                    !hasEvent && !isToday && !isSelected && "bg-secondary/40 text-foreground",
                    hasEvent && (isToday || isSelected) && "ring-2 ring-primary/40"
                  )}
                  style={eventBg ? { backgroundColor: eventBg } : undefined}
                >
                  <div className="text-center leading-none">{cell.day}</div>
                  {hasTasks ? (
                    <div
                      className={cn(
                        "mx-auto mt-0.5 h-1.5 w-1.5 rounded-full",
                        isSelected || isToday ? "bg-white" : "bg-red-500"
                      )}
                    />
                  ) : null}
                  {hasEvent ? (
                    <div
                      className="mx-auto mt-0.5 h-1 w-3 rounded-full"
                      style={{ backgroundColor: eventStyle.event.cor }}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
          <Button
            type="button"
            className="mt-3 w-full"
            onClick={() => setEventModalOpen(true)}
          >
            Inserir Evento
          </Button>
          {selectedDayISO ? (
            <button
              type="button"
              className="mt-2 w-full rounded border border-border px-2 py-1 text-xs"
              onClick={() => setSelectedDayISO(null)}
            >
              Limpar filtro de dia
            </button>
          ) : null}
          {sortedEvents.length > 0 ? (
            <div className="mt-3 space-y-2">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Eventos cadastrados
              </p>
              {sortedEvents.map((event) => {
                const { startISO, endISO } = normalizeRange(
                  event.dataInicioISO,
                  event.dataFimISO
                );
                const isActive = event.id === activeEventId;
                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => setActiveEventId(event.id)}
                    className={cn(
                      "w-full rounded-md border border-border px-2 py-2 text-left text-xs transition-colors",
                      isActive && "ring-2 ring-primary/40"
                    )}
                    style={{
                      borderLeftColor: event.cor,
                      borderLeftWidth: 4,
                      backgroundColor: `${event.cor}15`,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: event.cor }}
                      />
                      <p className="font-semibold">{event.titulo}</p>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {new Date(`${startISO}T00:00:00`).toLocaleDateString("pt-BR")} →{" "}
                      {new Date(`${endISO}T00:00:00`).toLocaleDateString("pt-BR")}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : null}
        </Card>

        <Card className="col-span-6 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Checklist de tarefas</h3>
            {selectedDayISO ? (
              <span className="text-xs text-muted-foreground">
                Filtrando: {new Date(`${selectedDayISO}T00:00:00`).toLocaleDateString("pt-BR")}
              </span>
            ) : null}
          </div>
          <div className="mt-3 grid grid-cols-[40px_1fr_180px] border-b border-border pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <p />
            <p>Título</p>
            <p>Data e hora</p>
          </div>
          <div className="mt-2 max-h-[470px] overflow-auto">
            {checklist.map((task) => {
              const overdue = isTaskOverdue(task);
              const isCompleted = task.status === "completed";
              return (
                <div
                  key={task.id}
                  className={cn(
                    "grid grid-cols-[40px_1fr_180px] items-center border-b border-border px-1 py-2 text-sm",
                    overdue && !isCompleted && "bg-red-50",
                    isCompleted && "opacity-70"
                  )}
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={isCompleted}
                    disabled={isCompleted}
                    onChange={() => setTaskStatus(task.id, "completed")}
                  />
                  <p
                    className={cn(
                      "flex items-center gap-2",
                      overdue && !isCompleted && "font-semibold text-red-600",
                      isCompleted && "line-through"
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          getCategoryById(taskLabels, task.labelId).color,
                      }}
                    />
                    {task.titulo}
                  </p>
                  <p
                    className={cn(
                      overdue && !isCompleted ? "text-red-600" : "text-muted-foreground"
                    )}
                  >
                    {task.diaISO && task.hora
                      ? new Date(`${task.diaISO}T${task.hora}:00`).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                    {overdue && !isCompleted ? " • atrasada" : ""}
                    {isCompleted ? " • concluída" : ""}
                  </p>
                </div>
              );
            })}
            {checklist.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{emptyMessage}</p>
            ) : null}
          </div>
        </Card>

        <Card className="col-span-3 p-5">
          <h3 className="text-base font-semibold">Resumo operacional</h3>
          <p className="mt-1 text-xs text-muted-foreground">Filtros de tarefas</p>
          <div className="mt-3 space-y-2">
            <Button
              type="button"
              variant={!selectedDayISO && activeFilter === "pending" ? "default" : "outline"}
              className={cn(
                "h-auto w-full justify-between px-3 py-3 text-sm",
                !selectedDayISO && activeFilter === "pending" && "ring-2 ring-primary/30"
              )}
              onClick={() => handleStatusFilter("pending")}
            >
              <span>Tarefas Pendentes</span>
              <span className="font-bold">{pendingCount}</span>
            </Button>
            <Button
              type="button"
              variant={!selectedDayISO && activeFilter === "completed" ? "default" : "outline"}
              className={cn(
                "h-auto w-full justify-between px-3 py-3 text-sm",
                !selectedDayISO && activeFilter === "completed" && "ring-2 ring-primary/30"
              )}
              onClick={() => handleStatusFilter("completed")}
            >
              <span>Tarefas Concluídas</span>
              <span className="font-bold">{completedCount}</span>
            </Button>
            <Button
              type="button"
              variant={!selectedDayISO && activeFilter === "overdue" ? "default" : "outline"}
              className={cn(
                "h-auto w-full justify-between px-3 py-3 text-sm",
                !selectedDayISO && activeFilter === "overdue" && "ring-2 ring-red-300"
              )}
              onClick={() => handleStatusFilter("overdue")}
            >
              <span className={!selectedDayISO && activeFilter === "overdue" ? "" : "text-red-600"}>
                Tarefas Atrasadas
              </span>
              <span className="font-bold text-red-600">{overdueCount}</span>
            </Button>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
