"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryFormModal } from "@/components/categories/category-form-modal";
import { useAppActions, useAppState } from "@/components/app-state";
import { getCategoryById, type CategoryKind } from "@/lib/categories";

const ADD_PRODUCT_TYPE_VALUE = "__add_product_type__";

type CategorySelectorProps = {
  kind: CategoryKind;
  value: string;
  onChange: (id: string) => void;
  label?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
  className?: string;
};

export function CategorySelector({
  kind,
  value,
  onChange,
  label,
  allowEmpty = false,
  emptyLabel,
  className,
}: CategorySelectorProps) {
  const { taskLabels, productCategories } = useAppState();
  const { addTaskLabel, addProductCategory } = useAppActions();
  const [createOpen, setCreateOpen] = useState(false);

  const items = kind === "task" ? taskLabels : productCategories;
  const defaultLabel = kind === "task" ? "Etiqueta" : "Tipo de produto";
  const createLabel = kind === "task" ? "Nova etiqueta" : "Adicionar novo tipo";
  const resolvedLabel = label ?? defaultLabel;
  const resolvedEmpty = emptyLabel ?? (kind === "task" ? "Sem etiqueta" : "Sem tipo");

  const selected = value ? getCategoryById(items, value) : null;

  function handleSelectChange(next: string) {
    if (kind === "product" && next === ADD_PRODUCT_TYPE_VALUE) {
      setCreateOpen(true);
      return;
    }
    onChange(next);
  }

  return (
    <div className={className}>
      <span className="mb-1 block text-sm font-medium">{resolvedLabel}</span>
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="min-w-[180px] flex-1 rounded-md border border-border bg-white px-3 py-2 text-sm"
          value={value}
          onChange={(e) => handleSelectChange(e.target.value)}
        >
          {allowEmpty ? <option value="">{resolvedEmpty}</option> : null}
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nome}
            </option>
          ))}
          {kind === "product" ? (
            <option value={ADD_PRODUCT_TYPE_VALUE}>{createLabel}</option>
          ) : null}
        </select>
        {kind === "task" ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4" />
            {createLabel}
          </Button>
        ) : null}
      </div>
      {selected && value ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Selecionado:{" "}
          <span
            className="inline-flex rounded-full px-2 py-0.5 font-medium"
            style={{
              backgroundColor: `${selected.color}22`,
              color: selected.color,
            }}
          >
            {selected.nome}
          </span>
        </p>
      ) : null}

      <CategoryFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        kind={kind}
        onSave={({ nome, color }) => {
          const created =
            kind === "task" ? addTaskLabel({ nome, color }) : addProductCategory({ nome, color });
          onChange(created.id);
        }}
      />
    </div>
  );
}

export function TaskLabelSelector(props: Omit<CategorySelectorProps, "kind">) {
  return <CategorySelector kind="task" {...props} />;
}

export function ProductCategorySelector(props: Omit<CategorySelectorProps, "kind">) {
  return <CategorySelector kind="product" {...props} />;
}
