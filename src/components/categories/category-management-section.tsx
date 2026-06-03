"use client";

import { useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CategoryBadge } from "@/components/categories/category-badge";
import { CategoryDeleteModal } from "@/components/categories/category-delete-modal";
import { CategoryFormModal } from "@/components/categories/category-form-modal";
import {
  countProductCategoryUsages,
  countTaskLabelUsages,
  type CategoryKind,
} from "@/lib/categories";
import type { AppTag } from "@/lib/model";

type CategoryManagementSectionProps = {
  kind: CategoryKind;
  items: AppTag[];
  usage: {
    tasks?: Parameters<typeof countTaskLabelUsages>[1];
    product?: Parameters<typeof countProductCategoryUsages>[1];
  };
  onAdd: (payload: { nome: string; color: string }) => void;
  onUpdate: (id: string, patch: { nome?: string; color?: string }) => void;
  onDelete: (id: string, strategy: { mode: "remove" } | { mode: "replace"; replacementId: string }) => void;
};

export function CategoryManagementSection({
  kind,
  items,
  usage,
  onAdd,
  onUpdate,
  onDelete,
}: CategoryManagementSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AppTag | null>(null);
  const [deleting, setDeleting] = useState<AppTag | null>(null);

  const sorted = useMemo(
    () => [...items].sort((a, b) => a.nome.localeCompare(b.nome)),
    [items]
  );

  const deleteUsageTotal = useMemo(() => {
    if (!deleting) return 0;
    if (kind === "task" && usage.tasks) {
      return countTaskLabelUsages(deleting.id, usage.tasks).total;
    }
    if (kind === "product" && usage.product) {
      return countProductCategoryUsages(deleting.id, usage.product).total;
    }
    return 0;
  }, [deleting, kind, usage]);

  const title = kind === "task" ? "Etiquetas de tarefas" : "Tipos de produto";
  const description =
    kind === "task"
      ? "Usadas em calendário, planejamento e organização de tarefas (estilo Google Agenda)."
      : "Usadas em biblioteca, produtos do evento, estoque e fornecedores.";

  return (
    <>
      <Card className="p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold uppercase">{title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            {kind === "task" ? "Nova Etiqueta" : "Novo Tipo de Produto"}
          </Button>
        </div>

        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum item cadastrado.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Nome</th>
                  <th className="px-3 py-2 font-medium">Cor</th>
                  <th className="px-3 py-2 text-center font-medium">Em uso</th>
                  <th className="px-3 py-2 text-right font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((item) => {
                  const count =
                    kind === "task" && usage.tasks
                      ? countTaskLabelUsages(item.id, usage.tasks).total
                      : kind === "product" && usage.product
                        ? countProductCategoryUsages(item.id, usage.product).total
                        : 0;
                  return (
                    <tr key={item.id} className="border-b border-border last:border-0">
                      <td className="px-3 py-2">
                        <CategoryBadge categoryId={item.id} items={items} kind={kind} />
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-4 w-4 rounded-full border border-border"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="font-mono text-xs">{item.color}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">{count}</td>
                      <td className="px-3 py-2 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditing(item);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDeleting(item)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CategoryFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        kind={kind}
        initialItem={editing}
        onSave={(payload) => {
          if (editing) onUpdate(editing.id, payload);
          else onAdd(payload);
          setEditing(null);
        }}
      />

      <CategoryDeleteModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        kind={kind}
        item={deleting}
        items={items}
        usageTotal={deleteUsageTotal}
        onConfirm={(strategy) => {
          if (deleting) onDelete(deleting.id, strategy);
        }}
      />
    </>
  );
}
