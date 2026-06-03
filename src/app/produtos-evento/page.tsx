"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAppState } from "@/components/app-state";
import { buildCatalogRows } from "@/lib/product-utils";
import { CategoryBadge } from "@/components/categories/category-badge";

export default function ProdutosEventoPage() {
  const {
    activeEvent,
    activeEventId,
    libraryProducts,
    eventCatalogProducts,
    updateEventCatalogProducao,
    removeEventCatalogProduct,
    productCategories,
  } = useAppState();

  const [tagFiltro, setTagFiltro] = useState("");

  const catalogRows = useMemo(() => {
    const rows = buildCatalogRows(eventCatalogProducts, libraryProducts, activeEventId);
    if (!tagFiltro) return rows;
    return rows.filter(({ library }) => library.categoriaId === tagFiltro);
  }, [eventCatalogProducts, libraryProducts, activeEventId, tagFiltro]);

  return (
    <AppShell title="Produtos do Evento">
      <div className="grid h-[calc(100vh-150px)] grid-cols-12 gap-4">
        <div className="col-span-12">
          <p className="text-sm text-muted-foreground">
            {activeEvent
              ? `Planejamento — ${activeEvent.titulo} · ${activeEvent.preparacaoDias} ${
                  activeEvent.preparacaoDias === 1 ? "dia" : "dias"
                } de preparação · evento ${activeEvent.duracaoDias} ${
                  activeEvent.duracaoDias === 1 ? "dia" : "dias"
                }`
              : "Selecione um evento no seletor acima."}
          </p>
        </div>

        <Card className="col-span-12 overflow-auto p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold uppercase">Planejamento de estoque</h3>
            <select
              className="rounded-md border border-border bg-white px-3 py-1.5 text-sm"
              value={tagFiltro}
              onChange={(e) => setTagFiltro(e.target.value)}
            >
              <option value="">Categoria: todas</option>
              {productCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.nome}
                </option>
              ))}
            </select>
          </div>

          {!activeEventId ? (
            <div className="grid min-h-[200px] place-content-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
              Selecione um evento.
            </div>
          ) : catalogRows.length === 0 ? (
            <div className="grid min-h-[200px] place-content-center rounded-lg border border-dashed border-border text-center text-sm text-muted-foreground">
              Nenhum produto vinculado. Use &quot;Adicionar ao Evento&quot; na Biblioteca de
              Produtos.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[800px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Produto</th>
                    <th className="px-3 py-2 font-medium">Categoria</th>
                    <th className="px-3 py-2 text-center font-medium">Estoque atual</th>
                    <th className="px-3 py-2 text-center font-medium">Produção para o evento</th>
                    <th className="px-3 py-2 text-center font-medium">Estoque total</th>
                    <th className="px-3 py-2 text-right font-medium">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {catalogRows.map(({ catalog, library, estoqueTotalEvento }) => (
                    <tr key={catalog.id} className="border-b border-border last:border-0">
                      <td className="px-3 py-2 font-medium">{library.nome}</td>
                      <td className="px-3 py-2">
                        <CategoryBadge
                          categoryId={library.categoriaId}
                          items={productCategories}
                          kind="product"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        {catalog.estoqueAtualReferencia}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {catalog.quantidadeProducaoEvento > 0 ? (
                          <input
                            type="number"
                            min={0}
                            className="w-20 rounded border border-border px-2 py-1 text-center"
                            value={catalog.quantidadeProducaoEvento}
                            onChange={(e) =>
                              updateEventCatalogProducao(catalog.id, Number(e.target.value))
                            }
                          />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center font-semibold">
                        {estoqueTotalEvento}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => removeEventCatalogProduct(catalog.id)}
                        >
                          Remover
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
