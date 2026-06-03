"use client";

import { AppShell } from "@/components/layout/shell";
import { CategoryManagementSection } from "@/components/categories/category-management-section";
import { useAppActions, useAppState } from "@/components/app-state";

export default function EtiquetasECategoriasPage() {
  const {
    taskLabels,
    productCategories,
    tasks,
    metas,
    products,
    libraryProducts,
    saleProducts,
    suppliers,
  } = useAppState();
  const {
    addTaskLabel,
    updateTaskLabel,
    deleteTaskLabel,
    addProductCategory,
    updateProductCategory,
    deleteProductCategory,
  } = useAppActions();

  return (
    <AppShell title="Etiquetas e categorias">
      <p className="mb-4 text-sm text-muted-foreground">
        Gerencie etiquetas de tarefas e tipos de produto em um só lugar. As alterações
        refletem automaticamente em toda a aplicação.
      </p>
      <div className="space-y-6">
        <CategoryManagementSection
          kind="task"
          items={taskLabels}
          usage={{ tasks: { tasks, metas } }}
          onAdd={addTaskLabel}
          onUpdate={updateTaskLabel}
          onDelete={deleteTaskLabel}
        />
        <CategoryManagementSection
          kind="product"
          items={productCategories}
          usage={{
            product: { products, libraryProducts, saleProducts, suppliers },
          }}
          onAdd={addProductCategory}
          onUpdate={updateProductCategory}
          onDelete={deleteProductCategory}
        />
      </div>
    </AppShell>
  );
}
