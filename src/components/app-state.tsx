"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  computeEventDurationDays,
  computePreparationPeriodDays,
  getDaysUntilEventStart,
  getEventStatus,
  getEventTaskProgress,
  getMetasForEvent,
  getProductsForEvent,
  getSuppliersForEvent,
  getTasksForEvent,
  isTaskOverdue,
  normalizeRange,
  type EventStatus,
} from "@/lib/event-utils";
import {
  buildEmptyDayReturns,
  emptyDailyFinancial,
  normalizeEventClosingRecord,
} from "@/lib/closing-utils";
import {
  computeEstoqueTotalEvento,
  getCatalogForEvent,
  upsertLibraryFromPipelineProduct,
} from "@/lib/product-utils";
import { getSaleProductsForEvent } from "@/lib/sale-utils";
import {
  buildDefaultProductCategories,
  buildDefaultTaskLabels,
  migrateCategorySystems,
  normalizeCategory,
  resolveProductCategoryId,
  resolveSupplierProductCategoryId,
  resolveTaskLabelId,
  type DeleteCategoryStrategy,
} from "@/lib/categories";
import {
  EVENT_COLORS,
  META_COLORS,
  initialEvents,
  initialProductionEvent,
  initialProducts,
  initialEventCatalogProducts,
  initialEventClosings,
  initialLibraryProducts,
  initialSaleProducts,
  initialSuppliers,
  initialTasks,
  type AppEvent,
  type AppTag,
  type EventCatalogProduct,
  type LibraryProduct,
  type LibraryProductOrigin,
  type LibraryProductStatus,
  type Meta,
  type Product,
  type ProductStage,
  type ProductionEvent,
  type DailyFinancialEntry,
  type EventClosing,
  type TagId,
  type SaleProduct,
  type Supplier,
  type Task,
} from "@/lib/model";

type NewProduct = {
  nome: string;
  tipoProduto: TagId;
  descricao?: string;
  quantidadeProducao: number;
  gasto?: number;
  supplierId?: string;
};

export type ProductUpdatePatch = {
  nome?: string;
  tipoProduto?: TagId;
  descricao?: string;
  quantidadeProducao?: number;
  gasto?: number;
  supplierId?: string;
};

type NewLibraryProduct = {
  nome: string;
  categoriaId: TagId;
  precoUnitario: number;
  quantidadeEstoque: number;
  origem?: LibraryProductOrigin;
  status?: LibraryProductStatus;
};

type NewTask = Omit<Task, "id" | "status">;
type NewSupplier = Omit<Supplier, "id" | "createdAt">;
type NewMeta = Omit<Meta, "id" | "status" | "createdAt">;
type NewEvent = Omit<AppEvent, "id" | "duracaoDias" | "preparacaoDias">;
type NewSaleProduct = {
  nome: string;
  categoriaId: TagId;
  precoUnitario: number;
  quantidadeLevada: number;
  eventId: string;
};

type LegacyRecado = {
  id?: string;
  titulo: string;
  descricao?: string;
  cor?: string;
  data?: string;
  createdAt?: string;
  status?: string;
};

type LegacyProductionNote = {
  cor: string;
  titulo: string;
  corpo: string;
  data: string;
};

type LegacyProductionEvent = {
  nome?: string;
  colecaoNome?: string;
  dataEntradaISO?: string;
  dataSaidaISO?: string;
};

type PersistedState = {
  tasks: Task[];
  suppliers: Supplier[];
  products: Product[];
  metas?: Meta[];
  recados?: LegacyRecado[];
  events?: AppEvent[];
  saleProducts?: SaleProduct[];
  eventClosings?: EventClosing[];
  libraryProducts?: LibraryProduct[];
  eventCatalogProducts?: EventCatalogProduct[];
  activeEventId?: string | null;
  productionEvent?: LegacyProductionEvent | ProductionEvent;
  productionNote?: LegacyProductionNote;
  tags?: AppTag[];
  taskLabels?: AppTag[];
  productCategories?: AppTag[];
};

const STORAGE_KEY = "wireframe-app-state-v10";

export type AppStateActions = {
  setActiveEventId: (eventId: string | null) => void;
  addEvent: (event: NewEvent) => void;
  updateEvent: (eventId: string, event: Partial<AppEvent>) => void;
  addMeta: (meta: NewMeta) => void;
  setMetaStatus: (metaId: string, status: "pending" | "completed") => void;
  updateProductionEvent: (event: Partial<ProductionEvent>) => void;
  addTask: (task: NewTask) => void;
  rescheduleTask: (taskId: string, diaISO: string, hora: string) => void;
  setTaskStatus: (taskId: string, status: "pending" | "completed") => void;
  isTaskOverdue: (task: Task) => boolean;
  addSupplier: (supplier: NewSupplier) => void;
  setSupplierRating: (supplierId: string, avaliacao: number) => void;
  setSupplierNotes: (supplierId: string, observacoes: string) => void;
  addProduct: (product: NewProduct) => void;
  updateProduct: (productId: string, patch: ProductUpdatePatch) => void;
  addLibraryProduct: (product: NewLibraryProduct) => void;
  updateLibraryProduct: (productId: string, patch: Partial<NewLibraryProduct>) => void;
  deleteLibraryProduct: (productId: string) => void;
  dismissLibraryPipelineTag: (productId: string) => void;
  addLibraryProductToEvent: (
    libraryProductId: string,
    eventId: string,
    plan: { estoqueAtualReferencia: number; quantidadeProducaoEvento: number }
  ) => void;
  updateEventCatalogProducao: (catalogId: string, quantidadeProducaoEvento: number) => void;
  removeEventCatalogProduct: (catalogId: string) => void;
  syncSaleProductsFromEventCatalog: (eventId: string) => void;
  addSaleProduct: (product: NewSaleProduct) => void;
  updateSaleProductReturn: (productId: string, quantidadeRetornada: number) => void;
  setSaleProductSoldOut: (productId: string) => void;
  updateEventClosing: (eventId: string, patch: Partial<EventClosing>) => void;
  updateSaleProductDailyReturn: (
    productId: string,
    dayIndex: number,
    quantidadeRetornada: number,
    esgotado: boolean
  ) => void;
  updateDailyFinancial: (
    eventId: string,
    dayIndex: number,
    patch: Partial<
      Pick<
        DailyFinancialEntry,
        | "valorPix"
        | "valorCartao"
        | "valorDinheiro"
        | "despesaAlimentacao"
        | "despesaTransporte"
        | "despesaEstacionamento"
        | "despesaOutros"
      >
    >
  ) => void;
  assignSupplier: (productId: string, supplierId: string) => void;
  moveProductStage: (productId: string, stage: ProductStage) => void;
  addTaskLabel: (payload: { nome: string; color: string }) => AppTag;
  updateTaskLabel: (labelId: string, patch: { nome?: string; color?: string }) => void;
  deleteTaskLabel: (labelId: string, strategy: DeleteCategoryStrategy) => void;
  addProductCategory: (payload: { nome: string; color: string }) => AppTag;
  updateProductCategory: (categoryId: string, patch: { nome?: string; color?: string }) => void;
  deleteProductCategory: (categoryId: string, strategy: DeleteCategoryStrategy) => void;
};

type AppStateData = {
  tasks: Task[];
  suppliers: Supplier[];
  products: Product[];
  metas: Meta[];
  events: AppEvent[];
  saleProducts: SaleProduct[];
  libraryProducts: LibraryProduct[];
  eventCatalogProducts: EventCatalogProduct[];
  activeEventId: string | null;
  activeEvent: AppEvent | null;
  activeTasks: Task[];
  activeProducts: Product[];
  activeMetas: Meta[];
  /** Fornecedores do evento ativo, derivados dos produtos produzidos. */
  activeSuppliers: Supplier[];
  activeSaleProducts: SaleProduct[];
  activeEventCatalogProducts: EventCatalogProduct[];
  eventClosings: EventClosing[];
  activeEventClosing: EventClosing | null;
  eventStatus: EventStatus | null;
  daysRemaining: number;
  eventProgress: number;
  productionEvent: ProductionEvent;
  taskLabels: AppTag[];
  productCategories: AppTag[];
  hasHydrated: boolean;
};

type AppStateContextValue = AppStateData & AppStateActions;

const AppStateContext = createContext<AppStateContextValue | null>(null);
const AppStateActionsContext = createContext<AppStateActions | null>(null);

function readPersistedState(): PersistedState | null {
  if (typeof window === "undefined") return null;
  const raw =
    window.localStorage.getItem(STORAGE_KEY) ??
    window.localStorage.getItem("wireframe-app-state-v9") ??
    window.localStorage.getItem("wireframe-app-state-v6") ??
    window.localStorage.getItem("wireframe-app-state-v5") ??
    window.localStorage.getItem("wireframe-app-state-v3") ??
    window.localStorage.getItem("wireframe-app-state-v2") ??
    window.localStorage.getItem("wireframe-app-state-v1");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.suppliers) || !Array.isArray(parsed.products)) {
      return null;
    }
    return {
      tasks: parsed.tasks,
      suppliers: parsed.suppliers,
      products: parsed.products,
      metas: parsed.metas,
      recados: parsed.recados,
      events: parsed.events,
      saleProducts: parsed.saleProducts,
      eventClosings: parsed.eventClosings,
      libraryProducts: parsed.libraryProducts,
      eventCatalogProducts: parsed.eventCatalogProducts,
      activeEventId: parsed.activeEventId,
      productionEvent: parsed.productionEvent,
      productionNote: parsed.productionNote,
      tags: parsed.tags,
      taskLabels: parsed.taskLabels,
      productCategories: parsed.productCategories,
    };
  } catch {
    return null;
  }
}

function normalizeTask(task: Partial<Task>, taskLabels: AppTag[]): Task {
  return {
    id: task.id ?? `t-${Math.random().toString(36).slice(2, 8)}`,
    titulo: task.titulo ?? "",
    subtitulo: task.subtitulo ?? "",
    descricao: task.descricao ?? "",
    labelId: resolveTaskLabelId(task.labelId, taskLabels),
    diaISO: task.diaISO ?? "",
    hora: task.hora ?? "",
    status: task.status === "completed" ? "completed" : "pending",
    eventId: task.eventId,
  };
}

function normalizeMeta(meta: Partial<Meta>, taskLabels: AppTag[]): Meta {
  const legacyLabelId = (meta as Meta & { tagId?: string }).tagId;
  const taskLabelId = meta.taskLabelId
    ? resolveTaskLabelId(meta.taskLabelId, taskLabels)
    : legacyLabelId
      ? resolveTaskLabelId(legacyLabelId, taskLabels)
      : undefined;
  const labelColor = taskLabelId
    ? taskLabels.find((label) => label.id === taskLabelId)?.color
    : undefined;
  return {
    id: meta.id ?? `m-${Math.random().toString(36).slice(2, 8)}`,
    titulo: meta.titulo ?? "",
    descricao: meta.descricao ?? "",
    cor: meta.cor ?? labelColor ?? META_COLORS[0],
    taskLabelId,
    status: meta.status === "completed" ? "completed" : "pending",
    createdAt:
      typeof meta.createdAt === "string" ? meta.createdAt : new Date().toISOString(),
    eventId: meta.eventId,
  };
}

function normalizeEvent(event: Partial<AppEvent>): AppEvent {
  const { startISO, endISO } = normalizeRange(
    event.dataInicioISO ?? "",
    event.dataFimISO ?? ""
  );
  const duracaoDias =
    event.duracaoDias !== undefined
      ? Math.max(1, Math.round(event.duracaoDias))
      : computeEventDurationDays(startISO, endISO);

  const preparacaoLimiteISO =
    event.preparacaoLimiteISO?.trim() || startISO;
  const { startISO: prepInicioISO } = normalizeRange(
    event.preparacaoInicioISO?.trim() || preparacaoLimiteISO,
    preparacaoLimiteISO
  );
  const preparacaoDias =
    event.preparacaoDias !== undefined
      ? Math.max(0, Math.round(event.preparacaoDias))
      : computePreparationPeriodDays(prepInicioISO, preparacaoLimiteISO);

  return {
    id: event.id ?? `ev-${Math.random().toString(36).slice(2, 8)}`,
    titulo: event.titulo ?? "",
    descricao: event.descricao ?? "",
    dataInicioISO: startISO,
    dataFimISO: endISO,
    cor: event.cor ?? EVENT_COLORS[0],
    duracaoDias,
    preparacaoInicioISO: prepInicioISO,
    preparacaoLimiteISO,
    preparacaoDias,
  };
}

function migrateRecados(recados: LegacyRecado[], taskLabels: AppTag[]): Meta[] {
  return recados.map((item) =>
    normalizeMeta({
      id: item.id,
      titulo: item.titulo,
      descricao: item.descricao ?? "",
      cor: item.cor,
      status: item.status === "completed" ? "completed" : "pending",
      createdAt: item.createdAt,
    }, taskLabels)
  );
}

function migrateLegacyNote(note: LegacyProductionNote, taskLabels: AppTag[]): Meta | null {
  if (!note.titulo.trim() && !note.corpo.trim()) return null;
  return normalizeMeta({
    id: "m-legacy",
    titulo: note.titulo,
    descricao: note.corpo,
    cor: note.cor,
    status: "pending",
    createdAt: new Date().toISOString(),
  }, taskLabels);
}

function migrateEvents(
  events: AppEvent[] | undefined,
  legacyProduction: LegacyProductionEvent | ProductionEvent | undefined
): AppEvent[] {
  if (events && events.length > 0) {
    return events.map((event) => normalizeEvent(event));
  }
  const legacy = legacyProduction as LegacyProductionEvent | undefined;
  if (legacy?.dataEntradaISO && legacy?.dataSaidaISO) {
    return [
      normalizeEvent({
        id: "ev1",
        titulo: legacy.nome ?? "",
        descricao: "",
        dataInicioISO: legacy.dataEntradaISO,
        dataFimISO: legacy.dataSaidaISO,
        cor: EVENT_COLORS[0],
      }),
    ];
  }
  return [];
}

function normalizeProduct(product: Partial<Product>, productCategories: AppTag[]): Product {
  const quantidadeProducao = Math.max(
    0,
    Math.round(
      Number(
        product.quantidadeProducao ?? product.quantidade ?? 0
      )
    )
  );
  return {
    id: product.id ?? `p-${Math.random().toString(36).slice(2, 8)}`,
    nome: product.nome ?? "",
    tipoProduto: resolveProductCategoryId(
      typeof product.tipoProduto === "string" ? product.tipoProduto : undefined,
      productCategories
    ),
    descricao: typeof product.descricao === "string" ? product.descricao : "",
    colecao: typeof product.colecao === "string" ? product.colecao : "",
    quantidade: quantidadeProducao,
    quantidadeProducao,
    gasto: Math.max(0, Number(product.gasto ?? 0)),
    stage:
      product.stage === "producao" || product.stage === "finalizado"
        ? product.stage
        : "desenvolvimento",
    supplierId: product.supplierId,
    createdAt:
      typeof product.createdAt === "string"
        ? product.createdAt
        : new Date().toISOString(),
    eventId: product.eventId,
  };
}

type LegacySupplier = Partial<Supplier> & {
  localizacao?: string;
  tempoProducaoDias?: number;
  tempoEntregaDias?: number;
  notasAdicionais?: string;
  eventId?: string;
};

function normalizeSupplier(
  supplier: LegacySupplier,
  productCategories: AppTag[]
): Supplier {
  return {
    id: supplier.id ?? `s-${Math.random().toString(36).slice(2, 8)}`,
    nome: supplier.nome ?? "",
    tipoProduto: resolveSupplierProductCategoryId(supplier.tipoProduto ?? "", productCategories),
    estado: supplier.estado ?? supplier.localizacao ?? "",
    prazoProducaoDias: Number(
      supplier.prazoProducaoDias ?? supplier.tempoProducaoDias ?? 0
    ),
    prazoEntregaDias: Number(supplier.prazoEntregaDias ?? supplier.tempoEntregaDias ?? 0),
    contato: supplier.contato ?? "",
    observacoes: supplier.observacoes ?? supplier.notasAdicionais ?? "",
    avaliacao: Number(supplier.avaliacao ?? 0),
    tipoEntrega: supplier.tipoEntrega === "expressa" ? "expressa" : "normal",
    createdAt:
      typeof supplier.createdAt === "string"
        ? supplier.createdAt
        : new Date().toISOString(),
  };
}

function normalizeEventClosing(
  closing: Partial<EventClosing>,
  duracaoDias = 1
): EventClosing {
  return normalizeEventClosingRecord(closing, duracaoDias);
}

function normalizeLibraryProduct(
  product: Partial<LibraryProduct>,
  productCategories: AppTag[]
): LibraryProduct {
  const categoriaId = resolveProductCategoryId(product.categoriaId, productCategories);
  const now = new Date().toISOString();
  return {
    id: product.id ?? `lib-${Math.random().toString(36).slice(2, 8)}`,
    nome: product.nome ?? "",
    categoriaId,
    precoUnitario: Number(product.precoUnitario ?? 0),
    quantidadeEstoque: Number(product.quantidadeEstoque ?? 0),
    quantidadeProduzida:
      product.quantidadeProduzida !== undefined
        ? Math.max(0, Math.round(Number(product.quantidadeProduzida)))
        : undefined,
    supplierId: product.supplierId,
    custoProducao:
      product.custoProducao !== undefined
        ? Math.max(0, Number(product.custoProducao))
        : undefined,
    origem: product.origem === "pipeline" ? "pipeline" : "manual",
    status: product.status === "inativo" ? "inativo" : "ativo",
    novoNoPipeline: Boolean(product.novoNoPipeline),
    pipelineProductId: product.pipelineProductId,
    createdAt: product.createdAt ?? now,
    updatedAt: product.updatedAt ?? now,
  };
}

function normalizeEventCatalogProduct(
  item: Partial<EventCatalogProduct>,
  libraryStock?: number
): EventCatalogProduct {
  if (
    item.estoqueAtualReferencia !== undefined &&
    item.quantidadeProducaoEvento !== undefined
  ) {
    return {
      id: item.id ?? `ec-${Math.random().toString(36).slice(2, 8)}`,
      libraryProductId: item.libraryProductId ?? "",
      eventId: item.eventId ?? "",
      estoqueAtualReferencia: Math.max(0, Math.round(item.estoqueAtualReferencia)),
      quantidadeProducaoEvento: Math.max(0, Math.round(item.quantidadeProducaoEvento)),
    };
  }

  const desejada = Number(item.quantidadeDesejada ?? 0);
  const estoque = Math.max(0, Math.round(libraryStock ?? desejada));
  const producao = Math.max(0, desejada - estoque);

  return {
    id: item.id ?? `ec-${Math.random().toString(36).slice(2, 8)}`,
    libraryProductId: item.libraryProductId ?? "",
    eventId: item.eventId ?? "",
    estoqueAtualReferencia: producao > 0 ? estoque : Math.max(estoque, desejada),
    quantidadeProducaoEvento: producao,
  };
}

function normalizeSaleProduct(
  product: Partial<SaleProduct>,
  productCategories: AppTag[]
): SaleProduct {
  const categoriaId = resolveProductCategoryId(product.categoriaId, productCategories);
  return {
    id: product.id ?? `sp-${Math.random().toString(36).slice(2, 8)}`,
    nome: product.nome ?? "",
    categoriaId,
    precoUnitario: Number(product.precoUnitario ?? 0),
    quantidadeLevada: Number(product.quantidadeLevada ?? 0),
    quantidadeRetornada: Number(product.quantidadeRetornada ?? 0),
    esgotado: Boolean(product.esgotado),
    libraryProductId: product.libraryProductId,
    eventId: product.eventId ?? "",
    retornosPorDia: product.retornosPorDia?.map((day) => ({
      dayIndex: Number(day.dayIndex ?? 1),
      quantidadeRetornada: Math.max(0, Math.round(day.quantidadeRetornada ?? 0)),
      esgotado: Boolean(day.esgotado),
    })),
  };
}

function normalizeProductionEvent(
  event: Partial<LegacyProductionEvent | ProductionEvent>
): ProductionEvent {
  return {
    colecaoNome: event?.colecaoNome ?? "",
  };
}

function resolveActiveEventId(
  events: AppEvent[],
  storedId: string | null | undefined
): string | null {
  if (storedId && events.some((event) => event.id === storedId)) return storedId;
  return events[0]?.id ?? null;
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [suppliers, setSuppliers] = useState<Supplier[]>(initialSuppliers);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [metas, setMetas] = useState<Meta[]>([]);
  const [events, setEvents] = useState<AppEvent[]>(initialEvents);
  const [saleProducts, setSaleProducts] = useState<SaleProduct[]>(initialSaleProducts);
  const [eventClosings, setEventClosings] = useState<EventClosing[]>(initialEventClosings);
  const [libraryProducts, setLibraryProducts] =
    useState<LibraryProduct[]>(initialLibraryProducts);
  const [eventCatalogProducts, setEventCatalogProducts] = useState<EventCatalogProduct[]>(
    initialEventCatalogProducts
  );
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [productionEvent, setProductionEvent] =
    useState<ProductionEvent>(initialProductionEvent);
  const [taskLabels, setTaskLabels] = useState<AppTag[]>(() => buildDefaultTaskLabels());
  const [productCategories, setProductCategories] = useState<AppTag[]>(() =>
    buildDefaultProductCategories()
  );
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    try {
      const persisted = readPersistedState();
      if (!persisted) return;
      const { taskLabels: loadedTaskLabels, productCategories: loadedProductCategories } =
        migrateCategorySystems(persisted);
      setTaskLabels(loadedTaskLabels);
      setProductCategories(loadedProductCategories);
      const loadedEvents = migrateEvents(persisted.events, persisted.productionEvent);
      setTasks(persisted.tasks.map((task) => normalizeTask(task, loadedTaskLabels)));
      setSuppliers(
        persisted.suppliers.map((supplier) =>
          normalizeSupplier(supplier, loadedProductCategories)
        )
      );
      setProducts(
        persisted.products.map((product) => normalizeProduct(product, loadedProductCategories))
      );
      if (persisted.metas) {
        setMetas(persisted.metas.map((meta) => normalizeMeta(meta, loadedTaskLabels)));
      } else if (persisted.recados) {
        setMetas(migrateRecados(persisted.recados, loadedTaskLabels));
      } else if (persisted.productionNote) {
        const migrated = migrateLegacyNote(persisted.productionNote, loadedTaskLabels);
        setMetas(migrated ? [migrated] : []);
      } else {
        setMetas([]);
      }
      setEvents(loadedEvents);
      setSaleProducts(
        (persisted.saleProducts ?? []).map((product) =>
          normalizeSaleProduct(product, loadedProductCategories)
        )
      );
      setEventClosings(
        (persisted.eventClosings ?? []).map((closing) => {
          const event = loadedEvents.find((item) => item.id === closing.eventId);
          const duracao =
            event?.duracaoDias ??
            (event
              ? computeEventDurationDays(event.dataInicioISO, event.dataFimISO)
              : 1);
          return normalizeEventClosing(closing, duracao);
        })
      );
      const loadedLibrary = (persisted.libraryProducts ?? []).map((item) =>
        normalizeLibraryProduct(item, loadedProductCategories)
      );
      setLibraryProducts(loadedLibrary);
      setEventCatalogProducts(
        (persisted.eventCatalogProducts ?? []).map((item) =>
          normalizeEventCatalogProduct(
            item,
            loadedLibrary.find((lib) => lib.id === item.libraryProductId)?.quantidadeEstoque
          )
        )
      );
      setActiveEventId(resolveActiveEventId(loadedEvents, persisted.activeEventId));
      setProductionEvent(normalizeProductionEvent(persisted.productionEvent ?? {}));
    } catch (error) {
      console.error("Falha ao carregar estado persistido:", error);
    } finally {
      setHasHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    const timer = window.setTimeout(() => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          tasks,
          suppliers,
          products,
          metas,
          events,
          activeEventId,
          saleProducts,
          eventClosings,
          libraryProducts,
          eventCatalogProducts,
          productionEvent,
          taskLabels,
          productCategories,
        })
      );
    }, 300);
    return () => window.clearTimeout(timer);
  }, [
    tasks,
    suppliers,
    products,
    metas,
    events,
    activeEventId,
    saleProducts,
    eventClosings,
    libraryProducts,
    eventCatalogProducts,
    productionEvent,
    taskLabels,
    productCategories,
    hasHydrated,
  ]);

  useEffect(() => {
    if (!activeEventId) return;
    if (events.some((event) => event.id === activeEventId)) return;
    setActiveEventId(events[0]?.id ?? null);
  }, [events, activeEventId]);

  const activeEvent = useMemo(
    () => events.find((event) => event.id === activeEventId) ?? null,
    [events, activeEventId]
  );
  const activeTasks = useMemo(
    () => getTasksForEvent(tasks, activeEvent),
    [tasks, activeEvent]
  );
  const activeProducts = useMemo(
    () => getProductsForEvent(products, activeEventId),
    [products, activeEventId]
  );
  const activeMetas = useMemo(
    () => getMetasForEvent(metas, activeEventId),
    [metas, activeEventId]
  );
  /** Fornecedores utilizados no evento ativo (via produtos produzidos). */
  const activeSuppliers = useMemo(
    () => getSuppliersForEvent(products, suppliers, activeEventId),
    [products, suppliers, activeEventId]
  );
  const activeSaleProducts = useMemo(
    () => getSaleProductsForEvent(saleProducts, activeEventId),
    [saleProducts, activeEventId]
  );
  const activeEventCatalogProducts = useMemo(
    () => getCatalogForEvent(eventCatalogProducts, activeEventId),
    [eventCatalogProducts, activeEventId]
  );
  const activeEventClosing = useMemo(
    () => eventClosings.find((closing) => closing.eventId === activeEventId) ?? null,
    [eventClosings, activeEventId]
  );
  const referenceDate = new Date();
  const eventStatus = activeEvent ? getEventStatus(activeEvent, referenceDate) : null;
  const daysRemaining = activeEvent
    ? getDaysUntilEventStart(activeEvent, referenceDate)
    : 0;
  const eventProgress = useMemo(
    () => getEventTaskProgress(tasks, activeEvent),
    [tasks, activeEvent]
  );

  const activeEventIdRef = useRef(activeEventId);
  const productionEventRef = useRef(productionEvent);
  const libraryProductsRef = useRef(libraryProducts);
  const eventCatalogProductsRef = useRef(eventCatalogProducts);
  const eventsRef = useRef(events);
  activeEventIdRef.current = activeEventId;
  productionEventRef.current = productionEvent;
  libraryProductsRef.current = libraryProducts;
  eventCatalogProductsRef.current = eventCatalogProducts;
  eventsRef.current = events;
  const taskLabelsRef = useRef(taskLabels);
  const productCategoriesRef = useRef(productCategories);
  taskLabelsRef.current = taskLabels;
  productCategoriesRef.current = productCategories;

  const actions = useMemo<AppStateActions>(
    () => ({
      setActiveEventId,
      addEvent: (event) => {
        const { startISO, endISO } = normalizeRange(
          event.dataInicioISO,
          event.dataFimISO
        );
        const newId = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setEvents((prev) => [
          ...prev,
          normalizeEvent(
            {
              id: newId,
              ...event,
              dataInicioISO: startISO,
              dataFimISO: endISO,
            },
          ),
        ]);
        setActiveEventId(newId);
      },
      updateEvent: (eventId, partial) => {
        setEvents((prev) =>
          prev.map((event) => {
            if (event.id !== eventId) return event;
            const merged = { ...event, ...partial };
            if (partial.dataInicioISO !== undefined || partial.dataFimISO !== undefined) {
              const { startISO, endISO } = normalizeRange(
                merged.dataInicioISO,
                merged.dataFimISO
              );
              merged.dataInicioISO = startISO;
              merged.dataFimISO = endISO;
              if (
                partial.preparacaoLimiteISO === undefined &&
                event.preparacaoLimiteISO === event.dataInicioISO
              ) {
                merged.preparacaoLimiteISO = startISO;
              }
            }
            return normalizeEvent(merged);
          })
        );
      },
      addMeta: (meta) => {
        setMetas((prev) => [
          ...prev,
          normalizeMeta(
            {
              id: `m${prev.length + 1}`,
              ...meta,
              status: "pending",
              eventId: meta.eventId ?? activeEventIdRef.current ?? undefined,
            },
            taskLabelsRef.current
          ),
        ]);
      },
      setMetaStatus: (metaId, status) => {
        setMetas((prev) =>
          prev.map((meta) => (meta.id === metaId ? { ...meta, status } : meta))
        );
      },
      updateProductionEvent: (event) => {
        setProductionEvent((prev) => normalizeProductionEvent({ ...prev, ...event }));
      },
      addTask: (task) => {
        setTasks((prev) => [
          ...prev,
          normalizeTask(
            {
              id: `t${prev.length + 1}`,
              ...task,
              status: "pending",
              eventId: task.eventId ?? activeEventIdRef.current ?? undefined,
            },
            taskLabelsRef.current
          ),
        ]);
      },
      rescheduleTask: (taskId, diaISO, hora) => {
        setTasks((prev) =>
          prev.map((task) => (task.id === taskId ? { ...task, diaISO, hora } : task))
        );
      },
      setTaskStatus: (taskId, status) => {
        setTasks((prev) =>
          prev.map((task) => (task.id === taskId ? { ...task, status } : task))
        );
      },
      isTaskOverdue,
      addSupplier: (supplier) => {
        setSuppliers((prev) => [
          ...prev,
          normalizeSupplier(
            {
              id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              ...supplier,
              createdAt: new Date().toISOString(),
            },
            productCategoriesRef.current
          ),
        ]);
      },
      setSupplierRating: (supplierId, avaliacao) => {
        const rating = Math.min(5, Math.max(0, Math.round(avaliacao)));
        setSuppliers((prev) =>
          prev.map((supplier) =>
            supplier.id === supplierId ? { ...supplier, avaliacao: rating } : supplier
          )
        );
      },
      setSupplierNotes: (supplierId, observacoes) => {
        setSuppliers((prev) =>
          prev.map((supplier) =>
            supplier.id === supplierId ? { ...supplier, observacoes } : supplier
          )
        );
      },
      addProduct: (product) => {
        const eventId = activeEventIdRef.current;
        if (!eventId) return;
        const qty = Math.max(1, Math.round(product.quantidadeProducao));
        const colecao = productionEventRef.current.colecaoNome;
        setProducts((prev) => [
          ...prev,
          normalizeProduct(
            {
              id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              nome: product.nome,
              tipoProduto: product.tipoProduto,
              descricao: product.descricao ?? "",
              colecao,
              quantidadeProducao: qty,
              gasto: product.gasto ?? 0,
              supplierId: product.supplierId,
              stage: "desenvolvimento",
              eventId,
              createdAt: new Date().toISOString(),
            },
            productCategoriesRef.current
          ),
        ]);
      },
      updateProduct: (productId, patch) => {
        setProducts((prev) => {
          const next = prev.map((item) => {
            if (item.id !== productId) return item;
            return normalizeProduct(
              {
                ...item,
                ...patch,
                supplierId:
                  patch.supplierId !== undefined
                    ? patch.supplierId || undefined
                    : item.supplierId,
              },
              productCategoriesRef.current
            );
          });
          const updated = next.find((item) => item.id === productId);
          if (updated?.stage === "finalizado") {
            setLibraryProducts((lib) =>
              upsertLibraryFromPipelineProduct(
                lib,
                updated,
                productCategoriesRef.current,
                (partial, categories) => normalizeLibraryProduct(partial, categories)
              )
            );
          }
          return next;
        });
      },
      addLibraryProduct: (product) => {
        setLibraryProducts((prev) => [
          ...prev,
          normalizeLibraryProduct(
            {
              id: `lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              nome: product.nome,
              categoriaId: product.categoriaId,
              precoUnitario: product.precoUnitario,
              quantidadeEstoque: product.quantidadeEstoque,
              origem: product.origem ?? "manual",
              status: product.status ?? "ativo",
              novoNoPipeline: false,
            },
            productCategoriesRef.current
          ),
        ]);
      },
      updateLibraryProduct: (productId, patch) => {
        setLibraryProducts((prev) =>
          prev.map((item) =>
            item.id === productId
              ? normalizeLibraryProduct(
                  {
                    ...item,
                    ...patch,
                    novoNoPipeline: false,
                    updatedAt: new Date().toISOString(),
                  },
                  productCategoriesRef.current
                )
              : item
          )
        );
      },
      deleteLibraryProduct: (productId) => {
        setLibraryProducts((prev) => prev.filter((item) => item.id !== productId));
        setEventCatalogProducts((prev) =>
          prev.filter((item) => item.libraryProductId !== productId)
        );
      },
      dismissLibraryPipelineTag: (productId) => {
        setLibraryProducts((prev) =>
          prev.map((item) =>
            item.id === productId ? { ...item, novoNoPipeline: false } : item
          )
        );
      },
      addLibraryProductToEvent: (libraryProductId, eventId, plan) => {
        const library = libraryProductsRef.current.find(
          (item) => item.id === libraryProductId
        );
        if (!library || !eventId) return;
        const maxEstoque = Math.max(0, Math.round(library.quantidadeEstoque));
        const estoqueRef = Math.min(
          maxEstoque,
          Math.max(0, Math.round(plan.estoqueAtualReferencia))
        );
        const producao = Math.max(0, Math.round(plan.quantidadeProducaoEvento));
        setEventCatalogProducts((prev) => {
          if (
            prev.some(
              (item) =>
                item.libraryProductId === libraryProductId && item.eventId === eventId
            )
          ) {
            return prev;
          }
          return [
            ...prev,
            normalizeEventCatalogProduct({
              id: `ec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              libraryProductId,
              eventId,
              estoqueAtualReferencia: estoqueRef,
              quantidadeProducaoEvento: producao,
            }),
          ];
        });
      },
      updateEventCatalogProducao: (catalogId, quantidadeProducaoEvento) => {
        const qty = Math.max(0, Math.round(quantidadeProducaoEvento));
        setEventCatalogProducts((prev) =>
          prev.map((item) =>
            item.id === catalogId ? { ...item, quantidadeProducaoEvento: qty } : item
          )
        );
      },
      syncSaleProductsFromEventCatalog: (eventId) => {
        if (!eventId) return;
        const catalogItems = eventCatalogProductsRef.current.filter(
          (item) => item.eventId === eventId
        );
        if (catalogItems.length === 0) return;

        setSaleProducts((prev) => {
          const next = [...prev];
          catalogItems.forEach((catalogItem) => {
            const library = libraryProductsRef.current.find(
              (item) => item.id === catalogItem.libraryProductId
            );
            if (!library) return;

            const quantidadeLevada = computeEstoqueTotalEvento(catalogItem);
            const idx = next.findIndex(
              (sale) =>
                sale.eventId === eventId && sale.libraryProductId === catalogItem.libraryProductId
            );

            if (idx >= 0) {
              next[idx] = {
                ...next[idx],
                nome: library.nome,
                categoriaId: library.categoriaId,
                precoUnitario: library.precoUnitario,
                quantidadeLevada,
              };
            } else {
              next.push(
                normalizeSaleProduct(
                  {
                    id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    nome: library.nome,
                    categoriaId: library.categoriaId,
                    precoUnitario: library.precoUnitario,
                    quantidadeLevada,
                    quantidadeRetornada: 0,
                    esgotado: false,
                    eventId,
                    libraryProductId: catalogItem.libraryProductId,
                  },
                  productCategoriesRef.current
                )
              );
            }
          });
          return next;
        });
      },
      removeEventCatalogProduct: (catalogId) => {
        setEventCatalogProducts((prev) => prev.filter((item) => item.id !== catalogId));
      },
      addSaleProduct: (product) => {
        const eventId = product.eventId || activeEventIdRef.current;
        if (!eventId) return;
        setSaleProducts((prev) => [
          ...prev,
          normalizeSaleProduct(
            {
              id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              nome: product.nome,
              categoriaId: product.categoriaId,
              precoUnitario: product.precoUnitario,
              quantidadeLevada: product.quantidadeLevada,
              quantidadeRetornada: 0,
              esgotado: false,
              eventId,
            },
            productCategoriesRef.current
          ),
        ]);
      },
      updateSaleProductReturn: (productId, quantidadeRetornada) => {
        const qty = Math.max(0, Math.round(quantidadeRetornada));
        setSaleProducts((prev) =>
          prev.map((product) => {
            if (product.id !== productId) return product;
            const clamped = Math.min(qty, product.quantidadeLevada);
            return { ...product, quantidadeRetornada: clamped, esgotado: false };
          })
        );
      },
      setSaleProductSoldOut: (productId) => {
        setSaleProducts((prev) =>
          prev.map((product) =>
            product.id === productId
              ? { ...product, esgotado: true, quantidadeRetornada: 0 }
              : product
          )
        );
      },
      updateEventClosing: (eventId, patch) => {
        const event = eventsRef.current.find((item) => item.id === eventId);
        const duracao =
          event?.duracaoDias ??
          (event
            ? computeEventDurationDays(event.dataInicioISO, event.dataFimISO)
            : 1);

        setEventClosings((prev) => {
          const existing = prev.find((closing) => closing.eventId === eventId);
          const merged = existing
            ? { ...existing, ...patch, eventId }
            : { ...patch, eventId };
          const normalized = normalizeEventClosing(merged, duracao);
          if (existing) {
            return prev.map((closing) =>
              closing.eventId === eventId ? normalized : closing
            );
          }
          return [...prev, normalized];
        });

        if (patch.modoOperacional === "diario") {
          setSaleProducts((prev) =>
            prev.map((product) => {
              if (product.eventId !== eventId) return product;
              return {
                ...product,
                retornosPorDia: buildEmptyDayReturns(duracao).map((day, index) => ({
                  ...day,
                  quantidadeRetornada:
                    product.retornosPorDia?.[index]?.quantidadeRetornada ?? 0,
                  esgotado: product.retornosPorDia?.[index]?.esgotado ?? false,
                })),
              };
            })
          );
        }
      },
      updateSaleProductDailyReturn: (productId, dayIndex, quantidadeRetornada, esgotado) => {
        const qty = Math.max(0, Math.round(quantidadeRetornada));
        setSaleProducts((prev) =>
          prev.map((product) => {
            if (product.id !== productId || !product.retornosPorDia) return product;
            return {
              ...product,
              esgotado: false,
              quantidadeRetornada: 0,
              retornosPorDia: product.retornosPorDia.map((day) =>
                day.dayIndex === dayIndex
                  ? { ...day, quantidadeRetornada: esgotado ? 0 : qty, esgotado }
                  : day
              ),
            };
          })
        );
      },
      updateDailyFinancial: (eventId, dayIndex, patch) => {
        setEventClosings((prev) =>
          prev.map((closing) => {
            if (closing.eventId !== eventId) return closing;
            const event = eventsRef.current.find((item) => item.id === eventId);
            const duracao =
              event?.duracaoDias ??
              (event
                ? computeEventDurationDays(event.dataInicioISO, event.dataFimISO)
                : 1);
            const lancamentos = [...(closing.lancamentosDiarios ?? [])];
            const index = lancamentos.findIndex((entry) => entry.dayIndex === dayIndex);
            const base =
              index >= 0 ? lancamentos[index] : emptyDailyFinancial(dayIndex);
            const updated = { ...base, ...patch, dayIndex };
            if (index >= 0) lancamentos[index] = updated;
            else lancamentos.push(updated);
            return normalizeEventClosing(
              { ...closing, lancamentosDiarios: lancamentos },
              duracao
            );
          })
        );
      },
      assignSupplier: (productId, supplierId) => {
        setProducts((prev) => {
          const next = prev.map((p) =>
            p.id === productId ? { ...p, supplierId: supplierId || undefined } : p
          );
          const updated = next.find((p) => p.id === productId);
          if (updated?.stage === "finalizado") {
            setLibraryProducts((lib) =>
              upsertLibraryFromPipelineProduct(
                lib,
                updated,
                productCategoriesRef.current,
                (partial, categories) => normalizeLibraryProduct(partial, categories)
              )
            );
          }
          return next;
        });
      },
      moveProductStage: (productId, stage) => {
        setProducts((prev) => {
          const target = prev.find((p) => p.id === productId);
          if (stage === "finalizado" && target) {
            setLibraryProducts((lib) =>
              upsertLibraryFromPipelineProduct(
                lib,
                target,
                productCategoriesRef.current,
                (partial, categories) => normalizeLibraryProduct(partial, categories)
              )
            );
          }
          return prev.map((p) => (p.id === productId ? { ...p, stage } : p));
        });
      },
      addTaskLabel: (payload) => {
        const created = normalizeCategory(payload, "task");
        setTaskLabels((prev) => [...prev, created]);
        return created;
      },
      updateTaskLabel: (labelId, patch) => {
        setTaskLabels((prev) =>
          prev.map((item) =>
            item.id === labelId
              ? normalizeCategory({ ...item, ...patch, id: labelId }, "task")
              : item
          )
        );
      },
      deleteTaskLabel: (labelId, strategy) => {
        const fallbackId =
          strategy.mode === "replace"
            ? strategy.replacementId
            : taskLabelsRef.current[0]?.id ?? "planejamento";

        const reassign = (value: string) => {
          if (value !== labelId) return value;
          if (strategy.mode === "remove") return fallbackId ?? value;
          return strategy.replacementId;
        };

        setTasks((prev) =>
          prev.map((task) =>
            task.labelId === labelId ? { ...task, labelId: reassign(task.labelId) } : task
          )
        );
        setMetas((prev) =>
          prev.map((meta) =>
            meta.taskLabelId === labelId
              ? {
                  ...meta,
                  taskLabelId:
                    strategy.mode === "remove" ? undefined : strategy.replacementId,
                  cor:
                    strategy.mode === "replace"
                      ? taskLabelsRef.current.find((item) => item.id === strategy.replacementId)
                          ?.color ?? meta.cor
                      : meta.cor,
                }
              : meta
          )
        );
        setTaskLabels((prev) => prev.filter((item) => item.id !== labelId));
      },
      addProductCategory: (payload) => {
        const created = normalizeCategory(payload, "product");
        setProductCategories((prev) => [...prev, created]);
        return created;
      },
      updateProductCategory: (categoryId, patch) => {
        setProductCategories((prev) =>
          prev.map((item) =>
            item.id === categoryId
              ? normalizeCategory({ ...item, ...patch, id: categoryId }, "product")
              : item
          )
        );
      },
      deleteProductCategory: (categoryId, strategy) => {
        const fallbackId =
          strategy.mode === "replace"
            ? strategy.replacementId
            : productCategoriesRef.current.find((item) => item.id === "outros")?.id ??
              productCategoriesRef.current[0]?.id;

        const reassign = (value: string) => {
          if (value !== categoryId) return value;
          if (strategy.mode === "remove") return fallbackId ?? value;
          return strategy.replacementId;
        };

        setProducts((prev) =>
          prev.map((product) =>
            product.tipoProduto === categoryId
              ? { ...product, tipoProduto: reassign(product.tipoProduto) }
              : product
          )
        );
        setLibraryProducts((prev) =>
          prev.map((product) =>
            product.categoriaId === categoryId
              ? { ...product, categoriaId: reassign(product.categoriaId) }
              : product
          )
        );
        setSaleProducts((prev) =>
          prev.map((product) =>
            product.categoriaId === categoryId
              ? { ...product, categoriaId: reassign(product.categoriaId) }
              : product
          )
        );
        setSuppliers((prev) =>
          prev.map((supplier) =>
            supplier.tipoProduto === categoryId
              ? { ...supplier, tipoProduto: reassign(supplier.tipoProduto) }
              : supplier
          )
        );
        setProductCategories((prev) => prev.filter((item) => item.id !== categoryId));
      },
    }),
    []
  );

  const data = useMemo<AppStateData>(
    () => ({
      tasks,
      suppliers,
      products,
      metas,
      events,
      saleProducts,
      libraryProducts,
      eventCatalogProducts,
      activeEventId,
      activeEvent,
      activeTasks,
      activeProducts,
      activeMetas,
      activeSuppliers,
      activeSaleProducts,
      activeEventCatalogProducts,
      eventClosings,
      activeEventClosing,
      eventStatus,
      daysRemaining,
      eventProgress,
      productionEvent,
      taskLabels,
      productCategories,
      hasHydrated,
    }),
    [
      tasks,
      suppliers,
      products,
      metas,
      events,
      saleProducts,
      libraryProducts,
      eventCatalogProducts,
      activeEventId,
      activeEvent,
      activeTasks,
      activeProducts,
      activeMetas,
      activeSuppliers,
      activeSaleProducts,
      activeEventCatalogProducts,
      eventClosings,
      activeEventClosing,
      eventStatus,
      daysRemaining,
      eventProgress,
      productionEvent,
      taskLabels,
      productCategories,
      hasHydrated,
    ]
  );

  const value = useMemo<AppStateContextValue>(
    () => ({ ...data, ...actions }),
    [data, actions]
  );

  return (
    <AppStateActionsContext.Provider value={actions}>
      <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
    </AppStateActionsContext.Provider>
  );
}

export function useAppActions() {
  const ctx = useContext(AppStateActionsContext);
  if (!ctx) {
    throw new Error("useAppActions must be used within AppStateProvider");
  }
  return ctx;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used within AppStateProvider");
  }
  return ctx;
}
