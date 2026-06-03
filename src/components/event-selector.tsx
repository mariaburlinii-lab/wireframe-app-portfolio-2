"use client";

import { useAppState } from "@/components/app-state";
import { cn } from "@/lib/utils";

type EventSelectorProps = {
  className?: string;
  size?: "default" | "large";
};

export function EventSelector({ className, size = "default" }: EventSelectorProps) {
  const { events, activeEventId, setActiveEventId } = useAppState();

  return (
    <div className={cn("w-full", className)}>
      <label
        className={cn(
          "mb-1 block font-semibold text-foreground",
          size === "large" ? "text-sm uppercase tracking-wide" : "text-xs text-muted-foreground"
        )}
      >
        Evento ativo
      </label>
      <select
        className={cn(
          "w-full rounded-md border border-border bg-white font-medium text-foreground",
          size === "large" ? "px-4 py-3 text-base" : "px-3 py-2 text-sm"
        )}
        value={activeEventId ?? ""}
        onChange={(e) => setActiveEventId(e.target.value || null)}
      >
        <option value="">Selecione um evento</option>
        {events.map((event) => (
          <option key={event.id} value={event.id}>
            {event.titulo || "Sem título"}
          </option>
        ))}
      </select>
    </div>
  );
}
