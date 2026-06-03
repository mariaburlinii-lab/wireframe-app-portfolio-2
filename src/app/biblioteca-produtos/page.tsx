"use client";

import { useCallback, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { ModalPortal } from "@/components/modal-portal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAppState } from "@/components/app-state";
import { CategoryBadge } from "@/components/categories/category-badge";
import { ProductCategorySelector } from "@/components/categories/category-selector";
import {
  LIBRARY_ORIGIN_LABELS,
  LIBRARY_STATUS_LABELS,
  type LibraryProduct,
} from "@/lib/model";
import { formatCurrency } from "@/lib/sale-utils";

export default function BibliotecaProdutosPage() {
  const {
    productCategories,
    libraryProducts,
    events,
    addLibraryProduct,
    updateLibraryProduct,
    deleteLibraryProduct,
    dismissLibraryPipelineTag,
    addLibraryProductToEvent,
  } = useAppState();

  const [formOpen, setFormOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<LibraryProduct | null>(null);
  const [eventModalProduct, setEventModalProduct] = useState<LibraryProduct | null>(null);
  const [eventoId, setEventoId] = useState("");
  const [stockMode, setStockMode] = useState<"estoque" | "producao">("estoque");
  const [quantidadeProducao, setQuantidadeProducao] = useState("");

  const [nome, setNome] = useState("");
  const [categoriaId, setCategoriaId] = useState(productCategories[0]?.id ?? "sticker");
  const [precoUnitario, setPrecoUnitario] = useState("");
  const [quantidadeEstoque, setQuantidadeEstoque] = useState("");
  const [status, setStatus] = useState<"ativo" | "inativo">("ativo");
  const [tipoFiltro, setTipoFiltro] = useState("");

  const closeForm = useCallback(() => setFormOpen(false), []);
  const closeEventModal = useCallback(() => {
    setEventModalProduct(null);
    setEventoId("");
    setStockMode("estoque");
    setQuantidadeProducao("");
  }, []);

  function openEventModal(product: LibraryProduct) {
    setEventModalProduct(product);
    setEventoId(events[0]?.id ?? "");
    setStockMode("estoque");
    setQuantidadeProducao("");
  }

  const eventModalEstoqueAtual = eventModalProduct?.quantidadeEstoque ?? 0;
  const eventModalProducao =
    stockMode === "producao" ? Math.max(0, Math.round(Number(quantidadeProducao) || 0)) : 0;
  const eventModalEstoqueTotal = eventModalEstoqueAtual + eventModalProducao;

  const sortedLibrary = useMemo(() => {
    const base = tipoFiltro
      ? libraryProducts.filter((product) => product.categoriaId === tipoFiltro)
      : libraryProducts;
    return [...base].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }, [libraryProducts, tipoFiltro]);

  function resetForm() {
    setNome("");
    setPrecoUnitario("");
    setQuantidadeEstoque("");
    setCategoriaId(productCategories[0]?.id ?? "sticker");
    setStatus("ativo");
  }

  function openCreate() {
    setEditProduct(null);
    resetForm();
    setFormOpen(true);
  }

  function openEdit(product: LibraryProduct) {
    setEditProduct(product);
    setNome(product.nome);
    setCategoriaId(product.categoriaId);
    setPrecoUnitario(String(product.precoUnitario));
    setQuantidadeEstoque(String(product.quantidadeEstoque));
    setStatus(product.status);
    setFormOpen(true);
  }

  function handleSave() {
    if (!nome.trim()) return;
    const payload = {
      nome: nome.trim(),
      categoriaId,
      precoUnitario: Number(precoUnitario) || 0,
      quantidadeEstoque: Math.max(0, Math.round(Number(quantidadeEstoque) || 0)),
      status,
    };
    if (editProduct) {
      updateLibraryProduct(editProduct.id, payload);
    } else {
      addLibraryProduct(payload);
    }
    setFormOpen(false);
    setEditProduct(null);
    resetForm();
  }

  function handleAddToEvent() {
    if (!eventModalProduct || !eventoId) return;
    if (stockMode === "producao" && eventModalProducao < 1) return;
    addLibraryProductToEvent(eventModalProduct.id, eventoId, {
      estoqueAtualReferencia: eventModalEstoqueAtual,
      quantidadeProducaoEvento: eventModalProducao,
    });
    dismissLibraryPipelineTag(eventModalProduct.id);
    closeEventModal();
  }

  return (
    <AppShell title="Biblioteca de Produtos">
      <div className="grid h-[calc(100vh-150px)] grid-cols-12 gap-4">
        <div className="col-span-12 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Catálogo permanente de produtos do artista.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="rounded-md border border-border bg-white px-3 py-2 text-sm"
              value={tipoFiltro}
              onChange={(e) => setTipoFiltro(e.target.value)}
            >
              <option value="">Etiqueta: todas</option>
              {productCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.nome}
                </option>
              ))}
            </select>
            <Button onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            Novo produto
          </Button>
          </div>
        </div>

        <Card className="col-span-12 overflow-auto p-4">
          {sortedLibrary.length === 0 ? (
            <div className="grid min-h-[200px] place-content-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
              Nenhum produto na biblioteca. Finalize itens no Pipeline ou cadastre manualmente.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[960px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Produto</th>
                    <th className="px-3 py-2 font-medium">Categoria</th>
                    <th className="px-3 py-2 text-right font-medium">Preço</th>
                    <th className="px-3 py-2 text-center font-medium">Estoque</th>
                    <th className="px-3 py-2 font-medium">Origem</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 text-right font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedLibrary.map((product) => (
                    <tr key={product.id} className="border-b border-border last:border-0">
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{product.nome}</span>
                          {product.novoNoPipeline ? (
                            <span className="rounded-full bg-[#4285F4] px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                              Novo no Pipeline
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <CategoryBadge
                          categoryId={product.categoriaId}
                          items={productCategories}
                          kind="product"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(product.precoUnitario)}
                      </td>
                      <td className="px-3 py-2 text-center">{product.quantidadeEstoque}</td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {LIBRARY_ORIGIN_LABELS[product.origem]}
                      </td>
                      <td className="px-3 py-2">{LIBRARY_STATUS_LABELS[product.status]}</td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(product)}
                          >
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEventModal(product)}
                          >
                            Adicionar ao Evento
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deleteLibraryProduct(product.id)}
                          >
                            Excluir
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <ModalPortal open={formOpen} onClose={closeForm}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {editProduct ? "Editar produto" : "Novo produto"}
          </h2>
          <button
            type="button"
            className="rounded-md p-1 hover:bg-secondary"
            onClick={closeForm}
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4 text-sm">
              <label className="block space-y-1">
                <span className="font-medium">Nome</span>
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
                  <span className="font-medium">Preço unitário (R$)</span>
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
                  <span className="font-medium">Estoque atual</span>
                  <input
                    type="number"
                    min={0}
                    className="w-full rounded-md border border-border p-2"
                    value={quantidadeEstoque}
                    onChange={(e) => setQuantidadeEstoque(e.target.value)}
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium">Status</span>
                <select
                  className="w-full rounded-md border border-border p-2"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "ativo" | "inativo")}
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Inativo</option>
                </select>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={closeForm}>
                  Cancelar
                </Button>
                <Button onClick={handleSave} disabled={!nome.trim()}>
                  Salvar
                </Button>
              </div>
            </div>
      </ModalPortal>

      <ModalPortal open={Boolean(eventModalProduct)} onClose={closeEventModal}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Adicionar ao evento</h2>
          <button
            type="button"
            className="rounded-md p-1 hover:bg-secondary"
            onClick={closeEventModal}
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {eventModalProduct ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-md border border-border bg-secondary/30 p-3">
              <p className="text-xs text-muted-foreground">Nome do produto</p>
              <p className="font-semibold">{eventModalProduct.nome}</p>
              <p className="mt-2 text-xs text-muted-foreground">Estoque atual</p>
              <p className="font-semibold">{eventModalEstoqueAtual}</p>
            </div>

            <label className="block space-y-1">
              <span className="font-medium">Evento</span>
              <select
                className="w-full rounded-md border border-border p-2"
                value={eventoId}
                onChange={(e) => setEventoId(e.target.value)}
              >
                <option value="">Selecionar evento</option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.titulo}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-2">
              <p className="font-medium">Como utilizar o estoque neste evento?</p>
              <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3">
                <input
                  type="radio"
                  name="stockMode"
                  className="mt-1"
                  checked={stockMode === "estoque"}
                  onChange={() => setStockMode("estoque")}
                />
                <span>Utilizar apenas estoque atual</span>
              </label>
              <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3">
                <input
                  type="radio"
                  name="stockMode"
                  className="mt-1"
                  checked={stockMode === "producao"}
                  onChange={() => setStockMode("producao")}
                />
                <span>Produzir unidades adicionais para este evento</span>
              </label>
            </div>

            {stockMode === "producao" ? (
              <label className="block space-y-1">
                <span className="font-medium">Quantidade produzida para o evento</span>
                <input
                  type="number"
                  min={1}
                  className="w-full rounded-md border border-border p-2"
                  placeholder="Ex.: 15"
                  value={quantidadeProducao}
                  onChange={(e) => setQuantidadeProducao(e.target.value)}
                />
              </label>
            ) : null}

            <div className="rounded-md border border-border bg-secondary/30 p-3">
              <p className="text-xs text-muted-foreground">Estoque total para o evento</p>
              <p className="text-lg font-semibold">{eventModalEstoqueTotal}</p>
              {stockMode === "producao" ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {eventModalEstoqueAtual} em estoque + {eventModalProducao} produzidos
                </p>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={closeEventModal}>
                Cancelar
              </Button>
              <Button
                onClick={handleAddToEvent}
                disabled={
                  !eventoId || (stockMode === "producao" && eventModalProducao < 1)
                }
              >
                Confirmar
              </Button>
            </div>
          </div>
        ) : null}
      </ModalPortal>
    </AppShell>
  );
}
