"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { ModalPortal } from "@/components/modal-portal";
import { Button } from "@/components/ui/button";
import { CategoryBadge } from "@/components/categories/category-badge";
import type { CategoryKind, DeleteCategoryStrategy } from "@/lib/categories";
import type { AppTag } from "@/lib/model";

type CategoryDeleteModalProps = {
  open: boolean;
  onClose: () => void;
  kind: CategoryKind;
  item: AppTag | null;
  items: AppTag[];
  usageTotal: number;
  onConfirm: (strategy: DeleteCategoryStrategy) => void;
};

export function CategoryDeleteModal({
  open,
  onClose,
  kind,
  item,
  items,
  usageTotal,
  onConfirm,
}: CategoryDeleteModalProps) {
  const [mode, setMode] = useState<"remove" | "replace">("remove");
  const [replacementId, setReplacementId] = useState("");

  const replacementOptions = useMemo(
    () => items.filter((entry) => entry.id !== item?.id),
    [items, item?.id]
  );

  useEffect(() => {
    if (!open) return;
    setMode("remove");
    setReplacementId(replacementOptions[0]?.id ?? "");
  }, [open, replacementOptions]);

  if (!open || !item) return null;

  const noun = kind === "task" ? "etiqueta" : "tipo de produto";

  function handleConfirm() {
    if (usageTotal > 0 && mode === "replace" && !replacementId) return;
    onConfirm(
      usageTotal > 0 && mode === "replace" && replacementId
        ? { mode: "replace", replacementId }
        : { mode: "remove" }
    );
    onClose();
  }

  return (
    <ModalPortal open onClose={onClose}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Excluir {noun}</h2>
        <button type="button" className="rounded-md p-1 hover:bg-secondary" onClick={onClose}>
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-4 text-sm">
        <p>
          Deseja excluir <CategoryBadge categoryId={item.id} items={items} kind={kind} />?
        </p>

        {usageTotal > 0 ? (
          <>
            <p className="text-muted-foreground">
              Esta {noun} está em uso em {usageTotal} item(ns).
            </p>
            <div className="space-y-2 rounded-md border border-border p-3">
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="radio"
                  name="deleteCategoryMode"
                  checked={mode === "remove"}
                  onChange={() => setMode("remove")}
                  className="mt-1"
                />
                <span>Remover dos itens vinculados</span>
              </label>
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="radio"
                  name="deleteCategoryMode"
                  checked={mode === "replace"}
                  onChange={() => setMode("replace")}
                  className="mt-1"
                />
                <span>Substituir por outra {kind === "task" ? "etiqueta" : "categoria"}</span>
              </label>
              {mode === "replace" ? (
                <select
                  className="w-full rounded-md border border-border bg-white p-2"
                  value={replacementId}
                  onChange={(e) => setReplacementId(e.target.value)}
                >
                  {replacementOptions.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.nome}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          </>
        ) : (
          <p className="text-muted-foreground">Nenhum item vinculado.</p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" variant="outline" onClick={handleConfirm}>
            Excluir
          </Button>
        </div>
      </div>
    </ModalPortal>
  );
}
