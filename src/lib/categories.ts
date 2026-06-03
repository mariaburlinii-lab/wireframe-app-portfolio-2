import type {
  AppTag,
  LibraryProduct,
  Meta,
  Product,
  SaleProduct,
  Supplier,
  Task,
} from "@/lib/model";
import { PRODUCT_TYPES, SALE_CATEGORIES, TASK_LABELS } from "@/lib/model";

export type CategoryItem = AppTag;
export type CategoryKind = "task" | "product";

export const CATEGORY_COLOR_PRESETS = [
  "#EA4335",
  "#4285F4",
  "#34A853",
  "#FBBC05",
  "#9334E6",
  "#F472B6",
  "#9CA3AF",
  "#FF6D01",
  "#0D9488",
  "#64748B",
] as const;

const TASK_LABEL_SEED_IDS = new Set([
  ...TASK_LABELS.map((item) => item.id),
  "em_producao",
  "revisao",
  "finalizado",
  "prioridade_alta",
  "aguardando_fornecedor",
]);

const PRODUCT_CATEGORY_SEED_IDS = new Set([
  ...SALE_CATEGORIES.map((item) => item.id),
  ...PRODUCT_TYPES.map((item) => item.id),
  "adesivo_holografico",
  "chaveiro",
  "botton",
  "standee",
  "caneca",
  "camiseta",
  "papelaria",
]);

export function buildDefaultTaskLabels(): CategoryItem[] {
  const map = new Map<string, CategoryItem>();
  const add = (id: string, nome: string, color: string) => {
    if (!map.has(id)) map.set(id, { id, nome, color });
  };

  TASK_LABELS.forEach((item) => add(item.id, item.nome, item.color));
  add("em_producao", "Em Produção", "#34A853");
  add("revisao", "Revisão", "#FBBC05");
  add("finalizado", "Finalizado", "#9CA3AF");
  add("prioridade_alta", "Prioridade Alta", "#EA4335");
  add("aguardando_fornecedor", "Aguardando Fornecedor", "#9334E6");

  return Array.from(map.values()).sort((a, b) => a.nome.localeCompare(b.nome));
}

export function buildDefaultProductCategories(): CategoryItem[] {
  const map = new Map<string, CategoryItem>();
  const add = (id: string, nome: string, color: string) => {
    if (!map.has(id)) map.set(id, { id, nome, color });
  };

  SALE_CATEGORIES.forEach((item) => add(item.id, item.label, item.color));
  add("chaveiro", "Chaveiro", "#9334E6");
  add("botton", "Botton", "#F472B6");
  add("standee", "Standee", "#64748B");
  add("caneca", "Caneca", "#EA4335");
  add("camiseta", "Camiseta", "#4285F4");
  add("papelaria", "Papelaria", "#9CA3AF");
  if (!map.has("outros")) add("outros", "Outros", "#9CA3AF");

  return Array.from(map.values()).sort((a, b) => a.nome.localeCompare(b.nome));
}

export function normalizeCategory(item: Partial<CategoryItem>, prefix: CategoryKind): CategoryItem {
  const id =
    typeof item.id === "string" && item.id.trim()
      ? item.id.trim()
      : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    nome: (item.nome ?? "").trim() || "Sem nome",
    color:
      item.color && /^#[0-9A-Fa-f]{6}$/.test(item.color)
        ? item.color
        : CATEGORY_COLOR_PRESETS[0],
  };
}

function splitLegacyTags(unified: CategoryItem[]): {
  taskLabels: CategoryItem[];
  productCategories: CategoryItem[];
} {
  const taskLabels: CategoryItem[] = [];
  const productCategories: CategoryItem[] = [];
  const seenTask = new Set<string>();
  const seenProduct = new Set<string>();

  unified.forEach((tag) => {
    const normalized = normalizeCategory(tag, "task");
    const isTask = TASK_LABEL_SEED_IDS.has(normalized.id);
    const isProduct =
      PRODUCT_CATEGORY_SEED_IDS.has(normalized.id) ||
      normalized.id.startsWith("supplier_");

    if (isTask && !seenTask.has(normalized.id)) {
      taskLabels.push(normalized);
      seenTask.add(normalized.id);
    }
    if (isProduct && !seenProduct.has(normalized.id)) {
      productCategories.push(normalizeCategory(tag, "product"));
      seenProduct.add(normalized.id);
    }
    if (!isTask && !isProduct) {
      productCategories.push(normalizeCategory(tag, "product"));
      seenProduct.add(normalized.id);
    }
  });

  return { taskLabels, productCategories };
}

export function migrateCategorySystems(persisted?: {
  tags?: CategoryItem[];
  taskLabels?: CategoryItem[];
  productCategories?: CategoryItem[];
}) {
  if (persisted?.taskLabels?.length && persisted?.productCategories?.length) {
    return {
      taskLabels: persisted.taskLabels.map((item) => normalizeCategory(item, "task")),
      productCategories: persisted.productCategories.map((item) =>
        normalizeCategory(item, "product")
      ),
    };
  }

  if (persisted?.tags?.length) {
    const split = splitLegacyTags(persisted.tags);
    return {
      taskLabels:
        split.taskLabels.length > 0 ? split.taskLabels : buildDefaultTaskLabels(),
      productCategories:
        split.productCategories.length > 0
          ? split.productCategories
          : buildDefaultProductCategories(),
    };
  }

  if (persisted?.taskLabels?.length) {
    return {
      taskLabels: persisted.taskLabels.map((item) => normalizeCategory(item, "task")),
      productCategories: buildDefaultProductCategories(),
    };
  }

  if (persisted?.productCategories?.length) {
    return {
      taskLabels: buildDefaultTaskLabels(),
      productCategories: persisted.productCategories.map((item) =>
        normalizeCategory(item, "product")
      ),
    };
  }

  return {
    taskLabels: buildDefaultTaskLabels(),
    productCategories: buildDefaultProductCategories(),
  };
}

export function getCategoryById(
  items: CategoryItem[],
  id: string | undefined | null,
  fallbackName = "Sem categoria"
): CategoryItem {
  if (id) {
    const found = items.find((item) => item.id === id);
    if (found) return found;
  }
  const fallback = items.find((item) => item.id === "outros") ?? items[0];
  return (
    fallback ?? {
      id: id ?? "unknown",
      nome: id ?? fallbackName,
      color: "#9CA3AF",
    }
  );
}

export function resolveCategoryId(
  rawId: string | undefined | null,
  items: CategoryItem[],
  fallbackId?: string
): string {
  if (rawId && items.some((item) => item.id === rawId)) return rawId;
  if (rawId) {
    const byName = items.find(
      (item) => item.nome.toLowerCase() === String(rawId).trim().toLowerCase()
    );
    if (byName) return byName.id;
  }
  if (fallbackId && items.some((item) => item.id === fallbackId)) return fallbackId;
  return items.find((item) => item.id === "outros")?.id ?? items[0]?.id ?? "outros";
}

export function resolveTaskLabelId(rawId: string | undefined | null, items: CategoryItem[]) {
  return resolveCategoryId(rawId, items, items[0]?.id ?? "planejamento");
}

export function resolveProductCategoryId(
  rawId: string | undefined | null,
  items: CategoryItem[]
) {
  return resolveCategoryId(rawId, items, "outros");
}

export function resolveSupplierProductCategoryId(tipo: string, items: CategoryItem[]) {
  if (!tipo) return resolveProductCategoryId(null, items);
  if (items.some((item) => item.id === tipo)) return tipo;
  const byName = items.find(
    (item) => item.nome.toLowerCase() === tipo.trim().toLowerCase()
  );
  if (byName) return byName.id;
  const legacy = tipo.replace(/^supplier_/, "");
  if (items.some((item) => item.id === legacy)) return legacy;
  return resolveProductCategoryId(tipo, items);
}

export type TaskLabelUsageSnapshot = {
  tasks: number;
  metas: number;
  total: number;
};

export type ProductCategoryUsageSnapshot = {
  products: number;
  libraryProducts: number;
  saleProducts: number;
  suppliers: number;
  total: number;
};

export function countTaskLabelUsages(
  labelId: string,
  data: { tasks: Task[]; metas: Meta[] }
): TaskLabelUsageSnapshot {
  const tasks = data.tasks.filter((item) => item.labelId === labelId).length;
  const metas = data.metas.filter((item) => item.taskLabelId === labelId).length;
  return { tasks, metas, total: tasks + metas };
}

export function countProductCategoryUsages(
  categoryId: string,
  data: {
    products: Product[];
    libraryProducts: LibraryProduct[];
    saleProducts: SaleProduct[];
    suppliers: Supplier[];
  }
): ProductCategoryUsageSnapshot {
  const products = data.products.filter((item) => item.tipoProduto === categoryId).length;
  const libraryProducts = data.libraryProducts.filter(
    (item) => item.categoriaId === categoryId
  ).length;
  const saleProducts = data.saleProducts.filter(
    (item) => item.categoriaId === categoryId
  ).length;
  const suppliers = data.suppliers.filter((item) => item.tipoProduto === categoryId).length;
  return {
    products,
    libraryProducts,
    saleProducts,
    suppliers,
    total: products + libraryProducts + saleProducts + suppliers,
  };
}

export type DeleteCategoryStrategy =
  | { mode: "remove" }
  | { mode: "replace"; replacementId: string };
