"use client";

import { useCallback, useEffect, useMemo } from "react";
import { Plus, X } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { ModalPortal } from "@/components/modal-portal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAppState } from "@/components/app-state";
import {
  buildStockSuggestions,
  computeOperationalSummary,
  computeSaleRowForClosing,
  emptyEventClosingFull,
  formatPercent,
} from "@/lib/closing-utils";
import { formatEventDurationDays } from "@/lib/event-utils";
import type { OperationalClosingMode } from "@/lib/model";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { CategoryBadge } from "@/components/categories/category-badge";
import { ProductCategorySelector } from "@/components/categories/category-selector";

function PlaceholderPanel({ title }: { title: string }) {
  return (
    <div className="grid min-h-[120px] place-content-center rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
      {title}
    </div>
  );
}

function ModeRadio({
  name,
  value,
  current,
  label,
  onChange,
}: {
  name: string;
  value: string;
  current: string;
  label: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 text-sm">
      <input
        type="radio"
        name={name}
        className="mt-1"
        checked={current === value}
        onChange={() => onChange(value)}
      />
      <span>{label}</span>
    </label>
  );
}

export default function FechamentoOperacionalPage() {
  const {
    activeEvent,
    activeEventId,
    activeSaleProducts,
    activeEventClosing,
    events,
    saleProducts,
    activeEventCatalogProducts,
    productCategories,
    addSaleProduct,
    updateSaleProductReturn,
    setSaleProductSoldOut,
    updateEventClosing,
    updateSaleProductDailyReturn,
    syncSaleProductsFromEventCatalog,
  } = useAppState();

  useEffect(() => {
    if (!activeEventId || activeEventCatalogProducts.length === 0) return;
    syncSaleProductsFromEventCatalog(activeEventId);
  }, [activeEventId, activeEventCatalogProducts, syncSaleProductsFromEventCatalog]);

  const [formOpen, setFormOpen] = useState(false);
  const closeForm = useCallback(() => setFormOpen(false), []);
  const [nome, setNome] = useState("");
  const [categoriaId, setCategoriaId] = useState(productCategories[0]?.id ?? "sticker");
  const [tagFiltro, setTagFiltro] = useState("");
  const [precoUnitario, setPrecoUnitario] = useState("");
  const [quantidadeLevada, setQuantidadeLevada] = useState("");

  const duracaoDias = activeEvent?.duracaoDias ?? 1;

  const closing = useMemo(() => {
    if (!activeEventId) return null;
    return activeEventClosing ?? emptyEventClosingFull(activeEventId);
  }, [activeEventId, activeEventClosing]);

  const modoOperacional: OperationalClosingMode = closing?.modoOperacional ?? "unico";

  const operational = useMemo(
    () => computeOperationalSummary(activeSaleProducts, modoOperacional),
    [activeSaleProducts, modoOperacional]
  );

  const rows = useMemo(() => {
    const base = tagFiltro
      ? activeSaleProducts.filter((product) => product.categoriaId === tagFiltro)
      : activeSaleProducts;
    return base.map((product) => ({
      product,
      ...computeSaleRowForClosing(product, modoOperacional),
    }));
  }, [activeSaleProducts, modoOperacional, tagFiltro]);

  const stockSuggestions = useMemo(
    () => buildStockSuggestions(saleProducts, events, activeEventId),
    [saleProducts, events, activeEventId]
  );

  function handleModeChange(mode: OperationalClosingMode) {
    if (!activeEventId) return;
    updateEventClosing(activeEventId, { modoOperacional: mode });
  }

  function handleAddProduct() {
    if (!nome.trim() || !activeEventId) return;
    addSaleProduct({
      nome: nome.trim(),
      categoriaId,
      precoUnitario: Number(precoUnitario) || 0,
      quantidadeLevada: Math.max(0, Math.round(Number(quantidadeLevada) || 0)),
      eventId: activeEventId,
    });
    setNome("");
    setPrecoUnitario("");
    setQuantidadeLevada("");
    setCategoriaId("sticker");
    setFormOpen(false);
  }

  const metricCards = [
    { label: "Quantidade levada", value: String(operational.quantidadeTotalLevada) },
    { label: "Quantidade vendida", value: String(operational.quantidadeTotalVendida) },
    { label: "Quantidade retornada", value: String(operational.quantidadeTotalRetornada) },
    { label: "Produtos esgotados", value: operational.produtosEsgotados },
    { label: "Taxa de venda", value: formatPercent(operational.taxaMediaVenda) },
  ];

  return (
    <AppShell title="Fechamento operacional">
      <div className="grid h-[calc(100vh-150px)] grid-cols-12 gap-4">
        <div className="col-span-12 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">
              {activeEvent
                ? `Planejamento e estoque — ${activeEvent.titulo}`
                : "Selecione um evento no seletor acima."}
            </p>
            {activeEvent ? (
              <p className="text-xs text-muted-foreground">
                Duração: {formatEventDurationDays(duracaoDias)}
              </p>
            ) : null}
          </div>
          <Button onClick={() => setFormOpen(true)} disabled={!activeEventId}>
            <Plus className="mr-1 h-4 w-4" />
            Adicionar produto
          </Button>
        </div>

        <Card className="col-span-12 p-4 lg:col-span-8">
          <h3 className="mb-3 text-sm font-semibold uppercase">Modo de fechamento</h3>
          <div className="mb-4 grid gap-2 sm:grid-cols-2">
            <ModeRadio
              name="modoOperacional"
              value="unico"
              current={modoOperacional}
              label="Fechamento único"
              onChange={(value) => handleModeChange(value as OperationalClosingMode)}
            />
            <ModeRadio
              name="modoOperacional"
              value="diario"
              current={modoOperacional}
              label="Fechamento diário"
              onChange={(value) => handleModeChange(value as OperationalClosingMode)}
            />
          </div>

          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
            {metricCards.map((card) => (
              <div
                key={card.label}
                className="rounded-md border border-border bg-secondary/30 p-3"
              >
                <p className="text-xs text-muted-foreground">{card.label}</p>
                <p className="mt-1 text-lg font-semibold">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold uppercase">Resultados do estoque</h3>
            <select
              className="rounded-md border border-border bg-white px-3 py-1.5 text-sm"
              value={tagFiltro}
              onChange={(e) => setTagFiltro(e.target.value)}
            >
              <option value="">Etiqueta: todas</option>
              {productCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.nome}
                </option>
              ))}
            </select>
          </div>
          {!activeEventId ? (
            <PlaceholderPanel title="Selecione um evento." />
          ) : rows.length === 0 ? (
            <PlaceholderPanel title="Nenhum produto. Vincule na Biblioteca ou adicione manualmente." />
          ) : modoOperacional === "unico" ? (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Produto</th>
                    <th className="px-3 py-2 font-medium">Categoria</th>
                    <th className="px-3 py-2 text-center font-medium">Qtd. levada</th>
                    <th className="px-3 py-2 text-center font-medium">Qtd. retornada</th>
                    <th className="px-3 py-2 text-center font-medium">Qtd. vendida</th>
                    <th className="px-3 py-2 text-center font-medium">Taxa</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ product, quantidadeVendida, taxaVenda }) => (
                    <tr key={product.id} className="border-b border-border last:border-0">
                      <td className="px-3 py-2 font-medium">{product.nome}</td>
                      <td className="px-3 py-2">
                        <CategoryBadge
                          categoryId={product.categoriaId}
                          items={productCategories}
                          kind="product"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">{product.quantidadeLevada}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-center gap-2">
                          <input
                            type="number"
                            min={0}
                            max={product.quantidadeLevada}
                            disabled={product.esgotado}
                            value={product.esgotado ? 0 : product.quantidadeRetornada}
                            onChange={(e) =>
                              updateSaleProductReturn(product.id, Number(e.target.value))
                            }
                            className="w-16 rounded border border-border px-2 py-1 text-center disabled:bg-secondary"
                          />
                          <Button
                            size="sm"
                            variant={product.esgotado ? "default" : "outline"}
                            onClick={() => setSaleProductSoldOut(product.id)}
                          >
                            Esgotado
                          </Button>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center font-medium">{quantidadeVendida}</td>
                      <td className="px-3 py-2 text-center">{formatPercent(taxaVenda)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-4">
              {Array.from({ length: duracaoDias }, (_, index) => index + 1).map((dayIndex) => (
                <div key={dayIndex} className="rounded-lg border border-border p-3">
                  <p className="mb-2 text-sm font-semibold">Dia {dayIndex}</p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                          <th className="px-2 py-1">Produto</th>
                          <th className="px-2 py-1 text-center">Retornada</th>
                          <th className="px-2 py-1 text-center">Esgotado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeSaleProducts.map((product) => {
                          const day = product.retornosPorDia?.find(
                            (entry) => entry.dayIndex === dayIndex
                          );
                          return (
                            <tr key={`${product.id}-${dayIndex}`} className="border-b border-border/60">
                              <td className="px-2 py-1">{product.nome}</td>
                              <td className="px-2 py-1 text-center">
                                <input
                                  type="number"
                                  min={0}
                                  disabled={day?.esgotado}
                                  value={day?.esgotado ? 0 : day?.quantidadeRetornada ?? 0}
                                  onChange={(e) =>
                                    updateSaleProductDailyReturn(
                                      product.id,
                                      dayIndex,
                                      Number(e.target.value),
                                      false
                                    )
                                  }
                                  className="w-16 rounded border border-border px-2 py-1 text-center"
                                />
                              </td>
                              <td className="px-2 py-1 text-center">
                                <Button
                                  size="sm"
                                  variant={day?.esgotado ? "default" : "outline"}
                                  onClick={() =>
                                    updateSaleProductDailyReturn(
                                      product.id,
                                      dayIndex,
                                      0,
                                      !day?.esgotado
                                    )
                                  }
                                >
                                  Esgotado
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Totais consolidados exibidos nas métricas acima.
              </p>
            </div>
          )}
        </Card>

        <div className="col-span-12 flex flex-col gap-4 overflow-auto lg:col-span-4">
          <Card className="p-4">
            <h3 className="mb-3 text-sm font-semibold uppercase">Sugestões de estoque</h3>
            <p className="mb-2 text-xs text-muted-foreground">
              Histórico de eventos anteriores. Média vendida por dia × duração do próximo evento (
              {duracaoDias}{" "}
              {duracaoDias === 1 ? "dia" : "dias"}).
            </p>
            {stockSuggestions.length === 0 ? (
              <PlaceholderPanel title="Sem sugestões no momento." />
            ) : (
              <div className="max-h-[280px] space-y-2 overflow-auto text-sm">
                {stockSuggestions.map((item) => (
                  <div key={item.id} className="rounded-md border border-border p-2">
                    <p className="font-medium">{item.nome}</p>
                    <p className="text-xs text-muted-foreground">
                      Último evento: {item.ultimoEvento}
                    </p>
                    <p className="mt-1 text-xs">
                      Levada: {item.quantidadeLevada} · Vendida: {item.quantidadeVendida}
                    </p>
                    <p className="text-xs">
                      Média/dia: {item.mediaVendidaPorDia} · Sugestão:{" "}
                      <span className="font-semibold">{item.sugestaoProximoEvento} un.</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <ModalPortal open={formOpen && Boolean(activeEventId)} onClose={closeForm}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Adicionar produto</h2>
          <button type="button" className="rounded-md p-1 hover:bg-secondary" onClick={closeForm}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4 text-sm">
          <label className="block space-y-1">
            <span className="font-medium">Nome do produto</span>
            <input
              className="w-full rounded-md border border-border p-2"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </label>
          <ProductCategorySelector
            label="Tipo de produto"
            value={categoriaId}
            onChange={setCategoriaId}
          />
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-medium">Preço (R$)</span>
              <input
                type="number"
                min={0}
                step="0.01"
                className="w-full rounded-md border border-border p-2"
                value={precoUnitario}
                onChange={(e) => setPrecoUnitario(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium">Quantidade levada</span>
              <input
                type="number"
                min={0}
                className="w-full rounded-md border border-border p-2"
                value={quantidadeLevada}
                onChange={(e) => setQuantidadeLevada(e.target.value)}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={closeForm}>
              Cancelar
            </Button>
            <Button onClick={handleAddProduct} disabled={!nome.trim()}>
              Salvar
            </Button>
          </div>
        </div>
      </ModalPortal>
    </AppShell>
  );
}
