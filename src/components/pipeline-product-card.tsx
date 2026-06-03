"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CategoryBadge } from "@/components/categories/category-badge";
import { ProductCategorySelector } from "@/components/categories/category-selector";
import type { ProductUpdatePatch } from "@/components/app-state";
import { getPlannedQuantity } from "@/lib/product-utils";
import { formatCurrency } from "@/lib/sale-utils";
import type { AppTag, Product, ProductStage, Supplier } from "@/lib/model";

type PipelineProductCardProps = {
  product: Product;
  productCategories: AppTag[];
  suppliers: Supplier[];
  onAssignSupplier: (productId: string, supplierId: string) => void;
  onUpdate: (productId: string, patch: ProductUpdatePatch) => void;
  onMove: (productId: string, stage: ProductStage) => void;
};

export function PipelineProductCard({
  product,
  productCategories,
  suppliers,
  onAssignSupplier,
  onUpdate,
  onMove,
}: PipelineProductCardProps) {
  const [editing, setEditing] = useState(false);
  const [nome, setNome] = useState(product.nome);
  const [tipoProduto, setTipoProduto] = useState(product.tipoProduto);
  const [quantidade, setQuantidade] = useState(String(getPlannedQuantity(product)));
  const [gasto, setGasto] = useState(String(product.gasto || ""));
  const [supplierId, setSupplierId] = useState(product.supplierId ?? "");

  useEffect(() => {
    setNome(product.nome);
    setTipoProduto(product.tipoProduto);
    setQuantidade(String(getPlannedQuantity(product)));
    setGasto(String(product.gasto || ""));
    setSupplierId(product.supplierId ?? "");
  }, [product]);

  const supplier = suppliers.find((item) => item.id === product.supplierId);
  const qty = getPlannedQuantity(product);
  const canEdit = product.stage !== "finalizado";

  function handleSave() {
    const qtyNum = Math.max(1, Math.round(Number(quantidade) || 0));
    onUpdate(product.id, {
      nome: nome.trim(),
      tipoProduto,
      quantidadeProducao: qtyNum,
      gasto: Math.max(0, Number(gasto) || 0),
      supplierId: supplierId || undefined,
    });
    if (supplierId) onAssignSupplier(product.id, supplierId);
    setEditing(false);
  }

  return (
    <div className="rounded-lg border border-border bg-white p-3 text-sm">
      {editing && canEdit ? (
        <div className="space-y-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium">Nome</span>
            <input
              className="w-full rounded border border-border p-2"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </label>
          <ProductCategorySelector
            label="Tipo de Produto"
            value={tipoProduto}
            onChange={setTipoProduto}
          />
          <label className="block space-y-1">
            <span className="text-xs font-medium">Quantidade Planejada</span>
            <input
              type="number"
              min={1}
              className="w-full rounded border border-border p-2"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium">Custo de Produção (R$)</span>
            <input
              type="number"
              min={0}
              step="0.01"
              className="w-full rounded border border-border p-2"
              value={gasto}
              onChange={(e) => setGasto(e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium">Fornecedor</span>
            <select
              className="w-full rounded border border-border bg-white p-2"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
            >
              <option value="">Selecionar fornecedor</option>
              {suppliers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleSave} disabled={!nome.trim()}>
              Salvar
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="font-semibold">{product.nome}</p>
          <p className="mt-1">
            <CategoryBadge
              categoryId={product.tipoProduto}
              items={productCategories}
              kind="product"
            />
          </p>
          <p className="mt-1 text-muted-foreground">Quantidade Planejada: {qty}</p>
          <p className="text-muted-foreground">
            Custo de Produção: {formatCurrency(product.gasto)}
          </p>
          <p className="text-muted-foreground">
            Fornecedor: {supplier?.nome ?? "—"}
          </p>
          {canEdit ? (
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => setEditing(true)}
            >
              Editar
            </Button>
          ) : null}
        </>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => onMove(product.id, "desenvolvimento")}>
          Desenvolvimento
        </Button>
        <Button size="sm" variant="outline" onClick={() => onMove(product.id, "producao")}>
          Produção
        </Button>
        <Button size="sm" variant="outline" onClick={() => onMove(product.id, "finalizado")}>
          Finalizado
        </Button>
      </div>
    </div>
  );
}
