"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ModalPortal } from "@/components/modal-portal";
import { Button } from "@/components/ui/button";
import { CATEGORY_COLOR_PRESETS, type CategoryKind } from "@/lib/categories";
import type { AppTag } from "@/lib/model";
import { cn } from "@/lib/utils";

type CategoryFormModalProps = {
  open: boolean;
  onClose: () => void;
  kind: CategoryKind;
  initialItem?: AppTag | null;
  onSave: (payload: { nome: string; color: string }) => void;
};

export function CategoryFormModal({
  open,
  onClose,
  kind,
  initialItem,
  onSave,
}: CategoryFormModalProps) {
  const [nome, setNome] = useState("");
  const [color, setColor] = useState<string>(CATEGORY_COLOR_PRESETS[0]);

  const title = kind === "task" ? "Etiqueta de tarefa" : "Tipo de produto";
  const nameLabel = kind === "task" ? "Nome da etiqueta" : "Nome do Tipo";

  useEffect(() => {
    if (!open) return;
    setNome(initialItem?.nome ?? "");
    setColor(initialItem?.color ?? CATEGORY_COLOR_PRESETS[0]);
  }, [open, initialItem]);

  function handleSubmit() {
    if (!nome.trim()) return;
    onSave({ nome: nome.trim(), color });
    onClose();
  }

  if (!open) return null;

  return (
    <ModalPortal open onClose={onClose}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          {initialItem ? `Editar ${title.toLowerCase()}` : `Nova ${title.toLowerCase()}`}
        </h2>
        <button type="button" className="rounded-md p-1 hover:bg-secondary" onClick={onClose}>
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-4 text-sm">
        <label className="block space-y-1">
          <span className="font-medium">{nameLabel}</span>
          <input
            className="w-full rounded-md border border-border p-2"
            placeholder={kind === "task" ? "Ex.: Urgente" : "Ex.: Sticker"}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
        </label>

        <div className="space-y-2">
          <span className="font-medium">Cor</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={cn(
                  "h-8 w-8 rounded-full border-2",
                  color === preset ? "border-foreground ring-2 ring-offset-1" : "border-transparent"
                )}
                style={{ backgroundColor: preset }}
                onClick={() => setColor(preset)}
                aria-label={`Cor ${preset}`}
              />
            ))}
          </div>
          <label className="flex items-center gap-2">
            <span className="text-muted-foreground">Personalizada:</span>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-9 w-14 cursor-pointer rounded border border-border"
            />
            <span className="font-mono text-xs">{color}</span>
          </label>
        </div>

        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted-foreground">Pré-visualização</p>
          <span
            className="mt-2 inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: `${color}22`,
              color,
              border: `1px solid ${color}55`,
            }}
          >
            {nome.trim() || nameLabel}
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={!nome.trim()}>
            Salvar
          </Button>
        </div>
      </div>
    </ModalPortal>
  );
}
