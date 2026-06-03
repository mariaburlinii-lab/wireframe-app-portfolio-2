"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import {
  buildMonthGrid,
  compareISO,
  isDateInRange,
  normalizeRange,
  toISODate,
} from "@/lib/event-utils";

type EventRangePickerProps = {
  dataInicioISO: string;
  dataFimISO: string;
  onChange: (startISO: string, endISO: string) => void;
  referenceDate?: Date;
  startLabel?: string;
  endLabel?: string;
  hint?: string;
};

export function EventRangePicker({
  dataInicioISO,
  dataFimISO,
  onChange,
  referenceDate = new Date(),
  startLabel = "Data de início",
  endLabel = "Data de término",
  hint = "Selecione a data de início e depois a data de término.",
}: EventRangePickerProps) {
  const [viewDate, setViewDate] = useState(() => {
    const base = new Date(referenceDate);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [hoverISO, setHoverISO] = useState<string | null>(null);
  const [selectingEnd, setSelectingEnd] = useState(false);

  const monthGrid = useMemo(() => buildMonthGrid(viewDate), [viewDate]);

  const previewEndISO =
    selectingEnd && hoverISO && dataInicioISO ? hoverISO : dataFimISO;

  function handleDayClick(iso: string) {
    if (!selectingEnd || !dataInicioISO) {
      onChange(iso, iso);
      setSelectingEnd(true);
      return;
    }

    const { startISO, endISO } = normalizeRange(dataInicioISO, iso);
    onChange(startISO, endISO);
    setSelectingEnd(false);
    setHoverISO(null);
  }

  function getCellState(iso: string) {
    const hasStart = Boolean(dataInicioISO);
    const hasEnd = Boolean(dataFimISO);
    const previewRange =
      hasStart && previewEndISO
        ? normalizeRange(dataInicioISO, previewEndISO)
        : null;

    const isStart = iso === dataInicioISO;
    const isEnd = iso === (previewEndISO || dataFimISO);
    const inRange =
      previewRange && isDateInRange(iso, previewRange.startISO, previewRange.endISO);

    return {
      isStart,
      isEnd: hasEnd && isEnd,
      inRange: Boolean(inRange),
      isActive: isStart || (hasEnd && isEnd),
    };
  }

  return (
    <div className="rounded-md border border-border p-3">
      <div className="mb-3 flex items-center justify-between text-sm">
        <button
          type="button"
          className="rounded border border-border px-2 py-1"
          onClick={() =>
            setViewDate((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))
          }
        >
          {"<"}
        </button>
        <span className="font-medium capitalize">
          {viewDate.toLocaleDateString("pt-BR", {
            month: "long",
            year: "numeric",
          })}
        </span>
        <button
          type="button"
          className="rounded border border-border px-2 py-1"
          onClick={() =>
            setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))
          }
        >
          {">"}
        </button>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-md border border-border bg-secondary/30 p-2">
          <p className="text-muted-foreground">{startLabel}</p>
          <p className="font-semibold">
            {dataInicioISO
              ? new Date(`${dataInicioISO}T00:00:00`).toLocaleDateString("pt-BR")
              : "Selecione"}
          </p>
        </div>
        <div className="rounded-md border border-border bg-secondary/30 p-2">
          <p className="text-muted-foreground">{endLabel}</p>
          <p className="font-semibold">
            {dataFimISO
              ? new Date(`${dataFimISO}T00:00:00`).toLocaleDateString("pt-BR")
              : selectingEnd
                ? "Selecione"
                : "—"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-xs">
        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
          <div key={day} className="py-1 text-center font-semibold text-muted-foreground">
            {day}
          </div>
        ))}
        {monthGrid.map((cell, index) => {
          if (!cell.iso) {
            return <div key={`blank-${index}`} className="h-9" />;
          }

          const state = getCellState(cell.iso);
          const isPast = compareISO(cell.iso, toISODate(referenceDate)) < 0;

          return (
            <button
              key={`${cell.iso}-${index}`}
              type="button"
              onClick={() => handleDayClick(cell.iso!)}
              onMouseEnter={() => selectingEnd && setHoverISO(cell.iso)}
              onMouseLeave={() => setHoverISO(null)}
              className={cn(
                "relative h-9 rounded-md text-sm transition-colors",
                state.inRange && !state.isActive && "bg-primary/15 text-foreground",
                state.isActive && "bg-primary font-bold text-white ring-2 ring-primary/50",
                !state.inRange && !state.isActive && "hover:bg-secondary",
                isPast && !state.isActive && "text-muted-foreground"
              )}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
