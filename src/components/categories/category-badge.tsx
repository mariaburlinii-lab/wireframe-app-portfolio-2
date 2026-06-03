"use client";

import { getCategoryById, type CategoryKind } from "@/lib/categories";
import type { AppTag } from "@/lib/model";

export function CategoryBadge({
  categoryId,
  items,
  kind,
  className,
}: {
  categoryId: string;
  items: AppTag[];
  kind: CategoryKind;
  className?: string;
}) {
  const item = getCategoryById(
    items,
    categoryId,
    kind === "task" ? "Sem etiqueta" : "Sem tipo"
  );
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${className ?? ""}`}
      style={{
        backgroundColor: `${item.color}22`,
        color: item.color,
        border: `1px solid ${item.color}55`,
      }}
    >
      {item.nome}
    </span>
  );
}
