"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAppState } from "@/components/app-state";
import { getCategoryById } from "@/lib/categories";
import { TaskLabelSelector } from "@/components/categories/category-selector";
import { getEventsForDay } from "@/lib/event-utils";

const DAY_WIDTH = 190;
const PIXELS_PER_MINUTE = 1;
const TOTAL_DAY_HEIGHT = 24 * 60 * PIXELS_PER_MINUTE;
const EXPAND_STEP = 14;
const SNAP_MINUTES = 10;
const HEADER_HEIGHT = 41;

function toISODate(date: Date) {
  const local = new Date(date);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
}

function parseMinutes(hora: string) {
  const match = hora.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return 0;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return h * 60 + m;
}

function formatDayLabel(date: Date) {
  return date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}

function toHourString(totalMinutes: number) {
  const minutes = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function CalendarioPage() {
  const { activeTasks, addTask, rescheduleTask, isTaskOverdue, events, taskLabels } =
    useAppState();
  const [formOpen, setFormOpen] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [subtitulo, setSubtitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [labelId, setLabelId] = useState(taskLabels[0]?.id ?? "planejamento");
  const [diaISO, setDiaISO] = useState("");
  const [hora, setHora] = useState("");
  const [startOffset, setStartOffset] = useState(-7);
  const [endOffset, setEndOffset] = useState(21);
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const hoursScrollRef = useRef<HTMLDivElement | null>(null);
  const syncSourceRef = useRef<"timeline" | "hours" | null>(null);
  const initializedRef = useRef(false);

  const pendingTasks = useMemo(
    () => activeTasks.filter((task) => task.status === "pending"),
    [activeTasks]
  );
  const recentes = useMemo(() => pendingTasks.slice(-5).reverse(), [pendingTasks]);
  const todayBase = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const days = useMemo(() => {
    const result: { iso: string; date: Date }[] = [];
    for (let offset = startOffset; offset <= endOffset; offset += 1) {
      const date = new Date(todayBase);
      date.setDate(todayBase.getDate() + offset);
      result.push({ iso: toISODate(date), date });
    }
    return result;
  }, [startOffset, endOffset, todayBase]);

  const hours = useMemo(
    () =>
      Array.from({ length: 25 }, (_, idx) =>
        `${String(idx).padStart(2, "0")}:00`
      ),
    []
  );

  useEffect(() => {
    if (!timelineRef.current || initializedRef.current) return;
    const indexOfToday = Math.abs(startOffset);
    timelineRef.current.scrollLeft = indexOfToday * DAY_WIDTH;
    initializedRef.current = true;
  }, [startOffset]);

  function handleHorizontalInfiniteScroll() {
    const el = timelineRef.current;
    if (!el) return;

    const leftGap = el.scrollLeft;
    const rightGap = el.scrollWidth - (el.scrollLeft + el.clientWidth);

    if (leftGap < DAY_WIDTH * 2) {
      setStartOffset((prev) => prev - EXPAND_STEP);
      requestAnimationFrame(() => {
        if (!timelineRef.current) return;
        timelineRef.current.scrollLeft += EXPAND_STEP * DAY_WIDTH;
      });
    } else if (rightGap < DAY_WIDTH * 2) {
      setEndOffset((prev) => prev + EXPAND_STEP);
    }
  }

  function handleTimelineScroll() {
    handleHorizontalInfiniteScroll();
    if (!timelineRef.current || !hoursScrollRef.current) return;
    if (syncSourceRef.current === "hours") {
      syncSourceRef.current = null;
      return;
    }
    syncSourceRef.current = "timeline";
    hoursScrollRef.current.scrollTop = timelineRef.current.scrollTop;
  }

  function handleHoursScroll() {
    if (!timelineRef.current || !hoursScrollRef.current) return;
    if (syncSourceRef.current === "timeline") {
      syncSourceRef.current = null;
      return;
    }
    syncSourceRef.current = "hours";
    timelineRef.current.scrollTop = hoursScrollRef.current.scrollTop;
  }

  function handleAddTask() {
    if (!titulo.trim() || !diaISO || !hora) return;
    addTask({
      titulo,
      subtitulo,
      descricao: descricao.trim(),
      labelId,
      diaISO,
      hora,
    });
    setTitulo("");
    setSubtitulo("");
    setDescricao("");
    setLabelId(taskLabels[0]?.id ?? "planejamento");
    setDiaISO("");
    setHora("");
    setFormOpen(false);
  }

  function handleTaskDragStart(event: DragEvent<HTMLDivElement>, taskId: string) {
    event.dataTransfer.setData("text/task-id", taskId);
    event.dataTransfer.effectAllowed = "move";
  }

  function handleDropOnDayColumn(
    event: DragEvent<HTMLDivElement>,
    dayISO: string
  ) {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("text/task-id");
    if (!taskId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const rawMinutes = (event.clientY - rect.top) / PIXELS_PER_MINUTE;
    const snapped = Math.round(rawMinutes / SNAP_MINUTES) * SNAP_MINUTES;
    const clamped = Math.max(0, Math.min(24 * 60 - SNAP_MINUTES, snapped));
    rescheduleTask(taskId, dayISO, toHourString(clamped));
  }

  return (
    <AppShell title="Calendário semanal">
      <div className="grid h-[calc(100vh-150px)] grid-cols-12 gap-4">
        <Card className="col-span-3 p-4">
          <h3 className="text-sm font-semibold tracking-wide">TAREFAS</h3>
          <div className="mt-3 space-y-2">
            {pendingTasks.map((task) => (
              <div key={task.id} className="flex items-center gap-2 rounded-md border border-border p-2 text-sm">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor:
                      getCategoryById(taskLabels, task.labelId).color,
                  }}
                />
                <span>{task.titulo}</span>
              </div>
            ))}
          </div>
          <Button
            className="mt-4 w-full justify-start gap-2"
            variant="outline"
            onClick={() => setFormOpen((v) => !v)}
          >
            <Plus className="h-4 w-4" />
            + adicionar nova tarefa
          </Button>
          {formOpen ? (
            <div className="mt-4 space-y-2 rounded-md border border-border p-3 text-sm">
              <p className="font-semibold">Nova Tarefa</p>
              <input className="w-full rounded border border-border p-2" placeholder="Título" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
              <input className="w-full rounded border border-border p-2" placeholder="Subtítulo" value={subtitulo} onChange={(e) => setSubtitulo(e.target.value)} />
              <textarea className="w-full rounded border border-border p-2" placeholder="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              <TaskLabelSelector label="Etiqueta" value={labelId} onChange={setLabelId} />
              <input className="w-full rounded border border-border p-2" type="date" value={diaISO} onChange={(e) => setDiaISO(e.target.value)} />
              <input className="w-full rounded border border-border p-2" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
              <Button className="w-full" onClick={handleAddTask}>
                Salvar tarefa
              </Button>
            </div>
          ) : null}
          <div className="mt-4 rounded-md border border-border p-3">
            <p className="mb-2 text-xs font-semibold uppercase">Recentes</p>
            <div className="space-y-1 text-xs text-muted-foreground">
              {recentes.map((task) => (
                <p key={`rec-${task.id}`} className="flex items-center gap-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        getCategoryById(taskLabels, task.labelId).color,
                    }}
                  />
                  {task.titulo}
                </p>
              ))}
            </div>
          </div>
        </Card>
        <Card className="col-span-9 overflow-hidden p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Maio - 2026
          </p>
          <h3 className="mb-3 text-lg font-semibold">calendário</h3>
          <div className="flex h-[560px] overflow-hidden rounded-md border border-border">
            <div className="w-[80px] border-r border-border bg-white">
              <div
                className="border-b border-border bg-secondary p-2 text-xs font-medium"
                style={{ height: HEADER_HEIGHT }}
              >
                Horário
              </div>
              <div
                ref={hoursScrollRef}
                onScroll={handleHoursScroll}
                className="h-[calc(560px-41px)] overflow-y-auto overflow-x-hidden"
              >
                <div style={{ height: TOTAL_DAY_HEIGHT }}>
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className="border-b border-border p-2 text-xs font-medium"
                      style={{ height: 60 }}
                    >
                      {hour}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div
              ref={timelineRef}
              onScroll={handleTimelineScroll}
              className="h-full flex-1 overflow-auto"
            >
              <div style={{ width: days.length * DAY_WIDTH }}>
                <div className="sticky top-0 z-20 flex border-b border-border bg-secondary">
                  {days.map((day) => {
                    const dayEvents = getEventsForDay(day.iso, events);
                    const event = dayEvents[0];
                    return (
                    <div
                      key={day.iso}
                      className="border-r border-border p-2 text-xs font-medium"
                      style={{
                        width: DAY_WIDTH,
                        height: HEADER_HEIGHT,
                        backgroundColor: event ? `${event.cor}33` : undefined,
                      }}
                    >
                      {formatDayLabel(day.date)}
                    </div>
                    );
                  })}
                </div>
                <div className="relative flex" style={{ height: TOTAL_DAY_HEIGHT }}>
                {days.map((day) => {
                  const dayEvents = getEventsForDay(day.iso, events);
                  const event = dayEvents[0];
                  return (
                  <div
                    key={day.iso}
                    className="relative border-r border-border"
                    style={{
                      width: DAY_WIDTH,
                      height: TOTAL_DAY_HEIGHT,
                      backgroundColor: event ? `${event.cor}08` : undefined,
                    }}
                    onDragOver={(dragEvent) => dragEvent.preventDefault()}
                    onDrop={(dragEvent) => handleDropOnDayColumn(dragEvent, day.iso)}
                  >
                    {Array.from({ length: 24 }, (_, idx) => (
                      <div
                        key={`${day.iso}-line-${idx}`}
                        className="border-b border-border"
                        style={{ height: 60 }}
                      />
                    ))}
                    {pendingTasks
                      .filter((task) => task.diaISO === day.iso)
                      .map((task) => {
                        const top = parseMinutes(task.hora) * PIXELS_PER_MINUTE;
                        const durationMinutes = 60;
                        return (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(event) => handleTaskDragStart(event, task.id)}
                            className={`absolute left-1 right-1 cursor-grab rounded-md border-l-4 p-2 text-xs text-white active:cursor-grabbing ${
                              isTaskOverdue(task) ? "ring-2 ring-red-300" : ""
                            }`}
                            style={{
                              top,
                              height: durationMinutes * PIXELS_PER_MINUTE,
                              backgroundColor:
                                getCategoryById(taskLabels, task.labelId).color,
                              borderLeftColor: isTaskOverdue(task) ? "#dc2626" : "#111827",
                            }}
                          >
                            [{task.titulo}]
                            <br />
                            {task.descricao}
                          </div>
                        );
                      })}
                  </div>
                  );
                })}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
