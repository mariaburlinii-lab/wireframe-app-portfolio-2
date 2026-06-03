"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/shell";
import { Card } from "@/components/ui/card";
import { PipelineProductCard } from "@/components/pipeline-product-card";
import { useAppState } from "@/components/app-state";

export default function PipelinePage() {
  const {
    activeProducts,
    suppliers,
    assignSupplier,
    moveProductStage,
    updateProduct,
    activeEvent,
    productCategories,
  } = useAppState();
  const [tagFiltro, setTagFiltro] = useState("");
  const filtered = tagFiltro
    ? activeProducts.filter((product) => product.tipoProduto === tagFiltro)
    : activeProducts;
  const devProducts = filtered.filter((product) => product.stage === "desenvolvimento");
  const prodProducts = filtered.filter((product) => product.stage === "producao");
  const finalized = filtered.filter((product) => product.stage === "finalizado");

  return (
    <AppShell title="Pipeline de produtos">
      {!activeEvent ? (
        <p className="mb-4 text-sm text-muted-foreground">Selecione um evento para ver o pipeline.</p>
      ) : null}
      <div className="mb-4">
        <select
          className="rounded-md border border-border bg-white px-3 py-2 text-sm"
          value={tagFiltro}
          onChange={(e) => setTagFiltro(e.target.value)}
        >
          <option value="">Tipo: todos</option>
          {productCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.nome}
            </option>
          ))}
        </select>
      </div>
      <div className="grid h-[calc(100vh-150px)] grid-cols-3 gap-4">
        <Card className="overflow-auto p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase">Desenvolvimento</h3>
          <div className="space-y-3">
            {devProducts.map((product) => (
              <PipelineProductCard
                key={product.id}
                product={product}
                productCategories={productCategories}
                suppliers={suppliers}
                onAssignSupplier={assignSupplier}
                onUpdate={updateProduct}
                onMove={moveProductStage}
              />
            ))}
          </div>
        </Card>
        <Card className="overflow-auto p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase">Produção</h3>
          <div className="space-y-3">
            {prodProducts.map((product) => (
              <PipelineProductCard
                key={product.id}
                product={product}
                productCategories={productCategories}
                suppliers={suppliers}
                onAssignSupplier={assignSupplier}
                onUpdate={updateProduct}
                onMove={moveProductStage}
              />
            ))}
          </div>
        </Card>
        <Card className="overflow-auto p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase">Finalizado</h3>
          {finalized.length === 0 ? (
            <div className="grid h-[90%] place-content-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
              ainda não tem nenhum produto finalizado :(
            </div>
          ) : (
            <div className="space-y-3">
              {finalized.map((product) => (
                <PipelineProductCard
                  key={product.id}
                  product={product}
                  productCategories={productCategories}
                  suppliers={suppliers}
                  onAssignSupplier={assignSupplier}
                  onUpdate={updateProduct}
                  onMove={moveProductStage}
                />
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
