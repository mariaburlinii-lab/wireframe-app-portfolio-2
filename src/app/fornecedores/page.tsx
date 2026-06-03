"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/components/app-state";
import { formatDaysCount, sortSuppliersByRating } from "@/lib/event-utils";
import { ProductCategorySelector } from "@/components/categories/category-selector";
import { CategoryBadge } from "@/components/categories/category-badge";
import {
  countProductsBySupplier,
  getEventIdsForSupplier,
} from "@/lib/product-utils";
import { BRAZILIAN_UF, type Supplier } from "@/lib/model";

export default function FornecedoresPage() {
  const {
    activeEvent,
    activeSuppliers,
    suppliers,
    products,
    events,
    productCategories,
    addSupplier,
    setSupplierRating,
    setSupplierNotes,
  } = useAppState();
  const [showForm, setShowForm] = useState(false);
  const [tipoFiltro, setTipoFiltro] = useState("");
  const [orderBy, setOrderBy] = useState("avaliacao");
  const [periodo, setPeriodo] = useState<"semana" | "mes" | "todos">("todos");
  const [nome, setNome] = useState("");
  const [tipoProduto, setTipoProduto] = useState("");
  const [prazoProducao, setPrazoProducao] = useState("");
  const [prazoEntrega, setPrazoEntrega] = useState("");
  const [estado, setEstado] = useState("");
  const [contato, setContato] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [avaliacaoInicial, setAvaliacaoInicial] = useState(0);

  const eventLinkedSuppliers = useMemo(
    () => sortSuppliersByRating(activeSuppliers),
    [activeSuppliers]
  );

  const periodSuppliers = useMemo(() => {
    if (periodo === "todos") return suppliers;
    const limitDate = new Date();
    if (periodo === "semana") limitDate.setDate(limitDate.getDate() - 7);
    if (periodo === "mes") limitDate.setMonth(limitDate.getMonth() - 1);
    return suppliers.filter(
      (supplier) => new Date(supplier.createdAt).getTime() >= limitDate.getTime()
    );
  }, [suppliers, periodo]);

  const filteredSuppliers = useMemo(() => {
    const base = tipoFiltro
      ? periodSuppliers.filter((supplier) => supplier.tipoProduto === tipoFiltro)
      : periodSuppliers;
    return [...base].sort((a, b) => {
      if (orderBy === "avaliacao") return b.avaliacao - a.avaliacao;
      if (orderBy === "prazoProducao") return a.prazoProducaoDias - b.prazoProducaoDias;
      if (orderBy === "estado") return a.estado.localeCompare(b.estado);
      return a.tipoProduto.localeCompare(b.tipoProduto);
    });
  }, [periodSuppliers, tipoFiltro, orderBy]);

  function handleCreateSupplier() {
    const producaoDias = Math.max(0, Math.round(Number(prazoProducao)));
    const entregaDias = Math.max(0, Math.round(Number(prazoEntrega)));
    if (!nome.trim() || !tipoProduto || !estado) return;
    addSupplier({
      nome: nome.trim(),
      tipoProduto,
      prazoProducaoDias: producaoDias,
      prazoEntregaDias: entregaDias,
      estado,
      contato: contato.trim(),
      observacoes: observacoes.trim(),
      avaliacao: avaliacaoInicial,
      tipoEntrega: "normal",
    });
    setNome("");
    setTipoProduto("");
    setPrazoProducao("");
    setPrazoEntrega("");
    setEstado("");
    setContato("");
    setObservacoes("");
    setAvaliacaoInicial(0);
    setShowForm(false);
  }

  return (
    <AppShell title="Biblioteca de fornecedores">
      <div className="grid h-[calc(100vh-150px)] grid-cols-12 gap-4">
        <Card className="col-span-12 p-4">
          {activeEvent ? (
            <div className="mb-4 rounded-lg border border-border bg-secondary/20 p-4">
              <h3 className="text-sm font-semibold uppercase">
                Fornecedores utilizados neste evento
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Evento: {activeEvent.titulo} — vinculados indiretamente via produtos
                produzidos
              </p>
              <div className="mt-3 grid gap-3">
                {eventLinkedSuppliers.map((supplier) => (
                  <SupplierCard
                    key={`ev-${supplier.id}`}
                    supplier={supplier}
                    products={products}
                    events={events}
                    productCategories={productCategories}
                    onRatingChange={setSupplierRating}
                    onNotesChange={setSupplierNotes}
                  />
                ))}
                {eventLinkedSuppliers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhum produto deste evento utiliza fornecedor cadastrado.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold uppercase">Biblioteca global</h3>
              <p className="text-xs text-muted-foreground">
                Fornecedores reutilizáveis em qualquer evento via produção
              </p>
            </div>
            <div className="flex gap-2">
              <select
                className="rounded-md border border-border bg-white px-3 text-sm"
                value={periodo}
                onChange={(e) =>
                  setPeriodo(e.target.value as "semana" | "mes" | "todos")
                }
              >
                <option value="semana">Período: semana</option>
                <option value="mes">Período: mês</option>
                <option value="todos">Período: todos</option>
              </select>
              <select
                className="rounded-md border border-border bg-white px-3 text-sm"
                value={tipoFiltro}
                onChange={(e) => setTipoFiltro(e.target.value)}
              >
                <option value="">Tipo: todos</option>
                {productCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.nome}
                  </option>
                ))}
              </select>
              <select
                className="rounded-md border border-border bg-white px-3 text-sm"
                value={orderBy}
                onChange={(e) => setOrderBy(e.target.value)}
              >
                <option value="avaliacao">Avaliação (do maior para menor)</option>
                <option value="estado">Estado</option>
                <option value="tipoProduto">Tipo de produto</option>
                <option value="prazoProducao">Prazo de produção</option>
              </select>
              <Button onClick={() => setShowForm((v) => !v)}>+ Novo fornecedor</Button>
            </div>
          </div>
          {showForm ? (
            <div className="mb-4 space-y-3 rounded-lg border border-border p-3 text-sm">
              <p className="font-semibold">Novo fornecedor</p>
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="text-xs text-muted-foreground">Nome *</span>
                  <input
                    className="w-full rounded border border-border p-2"
                    placeholder="Nome"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted-foreground">Contato</span>
                  <input
                    className="w-full rounded border border-border p-2"
                    placeholder="E-mail, telefone ou rede social"
                    value={contato}
                    onChange={(e) => setContato(e.target.value)}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted-foreground">Estado (UF) *</span>
                  <select
                    className="w-full rounded border border-border bg-white p-2"
                    value={estado}
                    onChange={(e) => setEstado(e.target.value)}
                  >
                    <option value="">Selecionar estado</option>
                    {BRAZILIAN_UF.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted-foreground">Prazo de produção (dias)</span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    className="w-full rounded border border-border p-2"
                    placeholder="Ex.: 15"
                    value={prazoProducao}
                    onChange={(e) => setPrazoProducao(e.target.value)}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted-foreground">Prazo de entrega (dias)</span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    className="w-full rounded border border-border p-2"
                    placeholder="Ex.: 7"
                    value={prazoEntrega}
                    onChange={(e) => setPrazoEntrega(e.target.value)}
                  />
                </label>
                <div className="col-span-1">
                  <ProductCategorySelector
                    label="Tipo de produto *"
                    value={tipoProduto}
                    onChange={setTipoProduto}
                  />
                </div>
              </div>
              <div>
                <p className="mb-1 text-xs text-muted-foreground">Avaliação inicial</p>
                <StarRating value={avaliacaoInicial} onChange={setAvaliacaoInicial} />
              </div>
              <label className="block space-y-1">
                <span className="text-xs text-muted-foreground">Observações</span>
                <textarea
                  className="w-full rounded border border-border p-2"
                  rows={2}
                  placeholder="Observações (opcional)"
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                />
              </label>
              <Button
                onClick={handleCreateSupplier}
                disabled={!nome.trim() || !tipoProduto || !estado}
              >
                Salvar fornecedor
              </Button>
            </div>
          ) : null}
          <div className="grid gap-3">
            {filteredSuppliers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum fornecedor na biblioteca. Cadastre o primeiro acima.
              </p>
            ) : null}
            {filteredSuppliers.map((supplier) => (
              <SupplierCard
                key={supplier.id}
                supplier={supplier}
                products={products}
                events={events}
                productCategories={productCategories}
                onRatingChange={setSupplierRating}
                onNotesChange={setSupplierNotes}
              />
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

function SupplierCard({
  supplier,
  products,
  events,
  productCategories,
  onRatingChange,
  onNotesChange,
}: {
  supplier: Supplier;
  products: ReturnType<typeof useAppState>["products"];
  events: ReturnType<typeof useAppState>["events"];
  productCategories: ReturnType<typeof useAppState>["productCategories"];
  onRatingChange: (id: string, rating: number) => void;
  onNotesChange: (id: string, notes: string) => void;
}) {
  const productCount = countProductsBySupplier(products, supplier.id);
  const eventTitles = getEventIdsForSupplier(products, supplier.id)
    .map((id) => events.find((event) => event.id === id)?.titulo ?? id)
    .filter(Boolean);

  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">{supplier.nome}</p>
        <StarRating
          value={supplier.avaliacao}
          onChange={(rating) => onRatingChange(supplier.id, rating)}
        />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-sm text-muted-foreground md:grid-cols-4">
        <CategoryBadge
          categoryId={supplier.tipoProduto}
          items={productCategories}
          kind="product"
        />
        <p>Estado: {supplier.estado || "—"}</p>
        <p>Prazo produção: {formatDaysCount(supplier.prazoProducaoDias)}</p>
        <p>Prazo entrega: {formatDaysCount(supplier.prazoEntregaDias)}</p>
        <p className="col-span-2">Contato: {supplier.contato || "—"}</p>
        <p className="col-span-2">
          Histórico: {productCount} produto{productCount === 1 ? "" : "s"}
          {eventTitles.length > 0
            ? ` · eventos: ${eventTitles.join(", ")}`
            : ""}
        </p>
      </div>
      <div className="mt-3">
        <p className="mb-1 text-xs font-medium text-muted-foreground">Observações</p>
        <textarea
          className="w-full rounded border border-border p-2 text-sm"
          rows={2}
          placeholder="Observações sobre o fornecedor..."
          value={supplier.observacoes}
          onChange={(e) => onNotesChange(supplier.id, e.target.value)}
        />
      </div>
    </div>
  );
}

function StarRating({
  value,
  onChange,
}: {
  value: number;
  onChange: (rating: number) => void;
}) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={star <= value ? "text-yellow-500" : "text-muted-foreground/40"}
          onClick={() => onChange(star)}
          aria-label={`${star} estrela${star > 1 ? "s" : ""}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
