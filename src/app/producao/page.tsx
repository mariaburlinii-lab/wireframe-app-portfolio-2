"use client";

import { useCallback, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { ModalPortal } from "@/components/modal-portal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAppState } from "@/components/app-state";
import {
  buildPreparationMilestones,
  formatDaysRemaining,
  formatEventDateRange,
  formatEventDurationDays,
  formatEventStatus,
  formatPreparationDateRange,
  formatPreparationMilestoneDate,
  formatPreparationPeriodDays,
  getPreparationLimitISO,
  toISODate,
} from "@/lib/event-utils";
import { getCategoryById } from "@/lib/categories";
import { getPlannedQuantity } from "@/lib/product-utils";
import { formatCurrency } from "@/lib/sale-utils";
import {
  ProductCategorySelector,
  TaskLabelSelector,
} from "@/components/categories/category-selector";
import { META_COLORS, type Product, ProductStage } from "@/lib/model";

function stageLabel(stage: ProductStage) {
  if (stage === "desenvolvimento") return "pendente";
  if (stage === "producao") return "em andamento";
  return "concluído";
}

function stageProgress(stage: ProductStage) {
  if (stage === "desenvolvimento") return 33;
  if (stage === "producao") return 66;
  return 100;
}

function productTypeLabel(
  id: Product["tipoProduto"],
  productCategories: ReturnType<typeof useAppState>["productCategories"]
) {
  return getCategoryById(productCategories, id).nome;
}

export default function ProducaoPage() {
  const {
    activeEvent,
    activeEventId,
    activeProducts,
    activeTasks,
    activeMetas,
    suppliers,
    eventStatus,
    daysRemaining,
    eventProgress,
    productionEvent,
    productCategories,
    addMeta,
    addProduct,
    moveProductStage,
    setMetaStatus,
    updateProductionEvent,
  } = useAppState();
  const [metaFormOpen, setMetaFormOpen] = useState(false);
  const [metaTitulo, setMetaTitulo] = useState("");
  const [metaDescricao, setMetaDescricao] = useState("");
  const [metaCor, setMetaCor] = useState<string>(META_COLORS[0]);
  const [metaTaskLabelId, setMetaTaskLabelId] = useState("");
  const [productModalOpen, setProductModalOpen] = useState(false);
  const closeProductModal = useCallback(() => setProductModalOpen(false), []);
  const [productNome, setProductNome] = useState("");
  const [productTipo, setProductTipo] = useState(productCategories[0]?.id ?? "sticker");
  const [tagFiltro, setTagFiltro] = useState("");
  const [productDescricao, setProductDescricao] = useState("");
  const [productQuantidadeProducao, setProductQuantidadeProducao] = useState("");
  const [productGasto, setProductGasto] = useState("");
  const [productSupplierId, setProductSupplierId] = useState("");

  const filteredProducts = useMemo(
    () =>
      tagFiltro
        ? activeProducts.filter((product) => product.tipoProduto === tagFiltro)
        : activeProducts,
    [activeProducts, tagFiltro]
  );

  const byStage = useMemo(
    () => ({
      desenvolvimento: filteredProducts.filter((p) => p.stage === "desenvolvimento"),
      producao: filteredProducts.filter((p) => p.stage === "producao"),
      finalizado: filteredProducts.filter((p) => p.stage === "finalizado"),
    }),
    [filteredProducts]
  );

  const stageChart = useMemo(
    () => [
      { label: "DESENVOLVIMENTO", value: byStage.desenvolvimento.length },
      { label: "PRODUÇÃO", value: byStage.producao.length },
      { label: "FINALIZADO", value: byStage.finalizado.length },
    ],
    [byStage]
  );

  const pendingTasksCount = activeTasks.filter((t) => t.status === "pending").length;

  const preparationMilestones = useMemo(
    () =>
      activeEvent
        ? buildPreparationMilestones(getPreparationLimitISO(activeEvent))
        : [],
    [activeEvent]
  );

  const todayISO = useMemo(() => toISODate(new Date()), []);

  const metasPendentes = useMemo(
    () =>
      [...activeMetas]
        .filter((meta) => meta.status === "pending")
        .sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
    [activeMetas]
  );

  function handleAddMeta() {
    if (!metaTitulo.trim()) return;
    addMeta({
      titulo: metaTitulo.trim(),
      descricao: metaDescricao.trim(),
      cor: metaCor,
      taskLabelId: metaTaskLabelId || undefined,
    });
    setMetaTitulo("");
    setMetaDescricao("");
    setMetaCor(META_COLORS[0]);
    setMetaTaskLabelId("");
    setMetaFormOpen(false);
  }

  function handleAddProduct() {
    const qty = Math.round(Number(productQuantidadeProducao));
    if (!productNome.trim() || !activeEventId || !qty || qty < 1) return;
    addProduct({
      nome: productNome.trim(),
      tipoProduto: productTipo,
      descricao: productDescricao.trim() || undefined,
      quantidadeProducao: qty,
      gasto: Math.max(0, Number(productGasto) || 0),
      supplierId: productSupplierId || undefined,
    });
    setProductNome("");
    setProductTipo(productCategories[0]?.id ?? "sticker");
    setProductDescricao("");
    setProductQuantidadeProducao("");
    setProductGasto("");
    setProductSupplierId("");
    setProductModalOpen(false);
  }

  return (
    <AppShell title="Dashboard de produção">
      <ModalPortal open={productModalOpen} onClose={closeProductModal}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Inserir Produto em Desenvolvimento</h2>
          <button
            type="button"
            className="rounded-md p-1 hover:bg-secondary"
            onClick={closeProductModal}
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4 text-sm">
              <label className="block space-y-1">
                <span className="font-medium">Nome do produto</span>
                <input
                  className="w-full rounded-md border border-border p-2"
                  placeholder="Nome do produto"
                  value={productNome}
                  onChange={(e) => setProductNome(e.target.value)}
                />
              </label>
              <ProductCategorySelector
                label="Tipo de produto"
                value={productTipo}
                onChange={setProductTipo}
              />
              <label className="block space-y-1">
                <span className="font-medium">Descrição (opcional)</span>
                <textarea
                  className="w-full rounded-md border border-border p-2"
                  rows={3}
                  placeholder="Descrição do produto"
                  value={productDescricao}
                  onChange={(e) => setProductDescricao(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium">Quantidade Planejada *</span>
                <input
                  type="number"
                  min={1}
                  required
                  className="w-full rounded-md border border-border p-2"
                  placeholder="Ex.: 50"
                  value={productQuantidadeProducao}
                  onChange={(e) => setProductQuantidadeProducao(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium">Custo de Produção (R$)</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="w-full rounded-md border border-border p-2"
                  placeholder="Ex.: 120"
                  value={productGasto}
                  onChange={(e) => setProductGasto(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium">Fornecedor</span>
                <select
                  className="w-full rounded-md border border-border bg-white p-2"
                  value={productSupplierId}
                  onChange={(e) => setProductSupplierId(e.target.value)}
                >
                  <option value="">Selecionar fornecedor</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.nome}
                    </option>
                  ))}
                </select>
              </label>
              <div className="rounded-md border border-border bg-secondary/30 p-3">
                <p className="text-xs text-muted-foreground">Status inicial</p>
                <p className="font-semibold">Em desenvolvimento</p>
              </div>
              <div className="rounded-md border border-border bg-secondary/30 p-3">
                <p className="text-xs text-muted-foreground">Evento vinculado</p>
                <p className="font-semibold">
                  {activeEvent?.titulo ?? "Nenhum evento selecionado"}
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={closeProductModal}>
                  Cancelar
                </Button>
                <Button
                  type="button"
                  onClick={handleAddProduct}
                  disabled={
                    !productNome.trim() ||
                    !activeEventId ||
                    !productQuantidadeProducao ||
                    Number(productQuantidadeProducao) < 1
                  }
                >
                  Salvar produto
                </Button>
              </div>
            </div>
      </ModalPortal>

      <div className="grid h-[calc(100vh-150px)] grid-cols-12 gap-4">
        <Card className="col-span-8 overflow-auto p-6">
          <p className="text-sm text-muted-foreground">
            [NOME] da coleção ou produtos em desenvolvimento
          </p>
          <input
            className="mt-1 w-full rounded-md border border-border bg-white p-2 text-base font-semibold"
            placeholder="Nome da coleção"
            value={productionEvent.colecaoNome}
            onChange={(e) => updateProductionEvent({ colecaoNome: e.target.value })}
          />

          <Button
            type="button"
            className="mt-4"
            onClick={() => setProductModalOpen(true)}
            disabled={!activeEventId}
          >
            Inserir Produto em Desenvolvimento
          </Button>

          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            {stageChart.map((item) => (
              <div key={item.label} className="rounded-lg border border-border bg-secondary/30 p-3">
                <p className="text-[10px] font-semibold tracking-wide">{item.label}</p>
                <p className="mt-1 text-2xl font-bold">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-4 text-center">
            <div className="rounded-lg border border-border p-5">
              <p className="text-xs uppercase text-muted-foreground">Progresso do evento</p>
              <p className="mt-2 text-2xl font-bold">{eventProgress}%</p>
            </div>
            <div className="rounded-lg border border-border p-5">
              <p className="text-xs uppercase text-muted-foreground">Countdown (preparação)</p>
              <p className="mt-2 text-2xl font-bold">
                {activeEvent ? formatDaysRemaining(daysRemaining) : "—"}
              </p>
            </div>
            <div className="rounded-lg border border-border p-5">
              <p className="text-xs uppercase text-muted-foreground">Status</p>
              <p className="mt-2 text-2xl font-bold">
                {eventStatus ? formatEventStatus(eventStatus) : "—"}
              </p>
            </div>
          </div>

          {activeEvent ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-white p-4">
                <p className="text-xs font-semibold uppercase text-muted-foreground">
                  Duração do Evento
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {formatEventDurationDays(activeEvent.duracaoDias)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatEventDateRange(activeEvent.dataInicioISO, activeEvent.dataFimISO)}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-white p-4">
                <p className="text-xs font-semibold uppercase text-muted-foreground">
                  Período de Preparação
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {formatPreparationPeriodDays(activeEvent.preparacaoDias)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatPreparationDateRange(
                    activeEvent.preparacaoInicioISO,
                    activeEvent.preparacaoLimiteISO
                  )}
                </p>
              </div>
            </div>
          ) : null}

          {activeEvent ? (
            <div className="mt-5 rounded-lg border border-border bg-secondary/20 p-4">
              <h3 className="text-sm font-semibold uppercase">Cronograma de preparação</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Marcos D-XX em relação à data limite da preparação (
                {new Date(
                  `${getPreparationLimitISO(activeEvent)}T00:00:00`
                ).toLocaleDateString("pt-BR")}
                ).
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {preparationMilestones.map((milestone) => {
                  const isPast = milestone.dateISO < todayISO;
                  const isToday = milestone.dateISO === todayISO;
                  return (
                    <div
                      key={milestone.label}
                      className={`rounded-md border border-border p-3 text-sm ${
                        isToday ? "bg-primary/10 ring-1 ring-primary/30" : "bg-white"
                      }`}
                    >
                      <p className="font-semibold">{milestone.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatPreparationMilestoneDate(milestone.dateISO)}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {isToday
                          ? "Marco hoje"
                          : isPast
                            ? "Marco atingido"
                            : `${milestone.daysBefore} dias antes do início`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold">Progresso do evento (tarefas concluídas)</p>
            <Progress value={eventProgress} />
            <p className="mt-2 text-xs text-muted-foreground">
              {activeTasks.filter((t) => t.status === "completed").length} de {activeTasks.length}{" "}
              tarefas concluídas para {activeEvent?.titulo ?? "o evento selecionado"}
            </p>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold uppercase">Itens em produção</h3>
              <select
                className="rounded-md border border-border bg-white px-3 py-1.5 text-sm"
                value={tagFiltro}
                onChange={(e) => setTagFiltro(e.target.value)}
              >
                <option value="">Etiqueta: todas</option>
                {productCategories.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-3">
              {filteredProducts.map((product) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  suppliers={suppliers}
                  productCategories={productCategories}
                  onMove={moveProductStage}
                />
              ))}
              {filteredProducts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {activeEvent
                    ? "Nenhum produto vinculado a este evento."
                    : "Selecione um evento para ver produtos."}
                </p>
              ) : null}
            </div>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            Fornecedores cadastrados: {suppliers.length} · Tarefas pendentes: {pendingTasksCount}
          </p>
        </Card>

        <Card className="col-span-4 flex flex-col overflow-hidden p-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-sm font-semibold">Metas</h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={() => setMetaFormOpen((v) => !v)}
            >
              <Plus className="h-4 w-4" />
              + Adicionar Meta
            </Button>
          </div>

          {metaFormOpen ? (
            <div className="mt-3 space-y-2 rounded-lg border border-border bg-secondary/20 p-3 text-sm">
              <p className="font-semibold">Nova Meta</p>
              <div className="flex flex-wrap gap-2">
                {META_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`h-6 w-6 rounded-full border-2 ${
                      metaCor === color ? "border-foreground" : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setMetaCor(color)}
                  />
                ))}
              </div>
              <input
                className="w-full rounded border border-border bg-white p-2"
                placeholder="Título"
                value={metaTitulo}
                onChange={(e) => setMetaTitulo(e.target.value)}
              />
              <textarea
                className="w-full rounded border border-border bg-white p-2"
                rows={3}
                placeholder="Descrição (opcional)"
                value={metaDescricao}
                onChange={(e) => setMetaDescricao(e.target.value)}
              />
              <TaskLabelSelector
                label="Etiqueta"
                value={metaTaskLabelId}
                onChange={setMetaTaskLabelId}
                allowEmpty
                emptyLabel="Sem etiqueta"
              />
              <Button type="button" className="w-full" onClick={handleAddMeta}>
                Salvar meta
              </Button>
            </div>
          ) : null}

          <div className="mt-3 flex-1 space-y-2 overflow-auto">
            {metasPendentes.map((meta) => (
              <div
                key={meta.id}
                className="rounded-lg border border-border p-3 text-sm"
                style={{ backgroundColor: `${meta.cor}33` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{meta.titulo}</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setMetaStatus(meta.id, "completed")}
                  >
                    Concluir
                  </Button>
                </div>
                {meta.descricao ? (
                  <p className="mt-2 text-muted-foreground">{meta.descricao}</p>
                ) : null}
              </div>
            ))}
            {metasPendentes.length === 0 ? (
              <div className="grid h-32 place-content-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
                {activeEvent ? "Nenhuma meta pendente." : "Selecione um evento."}
              </div>
            ) : null}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

function ProductRow({
  product,
  suppliers,
  productCategories,
  onMove,
}: {
  product: Product;
  suppliers: { id: string; nome: string }[];
  productCategories: ReturnType<typeof useAppState>["productCategories"];
  onMove: (productId: string, stage: ProductStage) => void;
}) {
  const supplier = suppliers.find((s) => s.id === product.supplierId);
  const progress = stageProgress(product.stage);

  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">[NOME] {product.nome}</p>
          <p className="text-xs capitalize text-muted-foreground">
            status: {stageLabel(product.stage)} |{" "}
            {productTypeLabel(product.tipoProduto, productCategories)}
          </p>
          {product.descricao ? (
            <p className="mt-1 text-xs text-muted-foreground">{product.descricao}</p>
          ) : null}
          <p className="text-xs text-muted-foreground">
            Quantidade Planejada: {getPlannedQuantity(product)}
          </p>
          <p className="text-xs text-muted-foreground">
            Custo de Produção: {formatCurrency(product.gasto)}
          </p>
          {supplier ? (
            <p className="text-xs text-muted-foreground">Fornecedor: {supplier.nome}</p>
          ) : (
            <p className="text-xs text-muted-foreground">Fornecedor não atribuído</p>
          )}
        </div>
        <p className="text-sm font-semibold">{progress}%</p>
      </div>
      <Progress className="mt-2" value={progress} />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onMove(product.id, "desenvolvimento")}
        >
          Desenvolvimento
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onMove(product.id, "producao")}
        >
          Produção
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onMove(product.id, "finalizado")}
        >
          Finalizado
        </Button>
      </div>
    </div>
  );
}
